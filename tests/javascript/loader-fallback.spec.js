const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { test, expect } = require( '@playwright/test' );
const {
	BOOMERANG_PATH,
	BOOMERANG_URL,
	CONSENT_LOADER_VARIANTS,
	STANDARD_LOADER_VARIANTS,
	parseBeaconParameters,
} = require( './fixtures/browser' );

const NO_PRELOAD_PAGE = 'https://shop.example.co.uk/first/';
const PRELOAD_PAGE = 'https://shop.example.co.uk/second/';
const BEACON_URL = 'https://collector.basicrum.test/beacon';

// Run the packaged loader while the parser is still in the head. Only the
// first page lacks preload support, so a second visit exercises both paths.
async function serveShop( page, loaderPath, { withdraw = false } = {} ) {
	const loader = fs.readFileSync( loaderPath, 'utf8' );
	const consent = CONSENT_LOADER_VARIANTS.includes( loaderPath );
	const shop = { downloads: 0, beacons: [], unexpectedRequests: [] };

	await page.route( '**/*', async ( route ) => {
		const url = route.request().url();

		if ( url === NO_PRELOAD_PAGE || url === PRELOAD_PAGE ) {
			return route.fulfill( {
				contentType: 'text/html',
				body: `<!doctype html><html><head><link rel="icon" href="data:,">
<script>
window.BOOMR = { url: '${ BOOMERANG_URL }', requireBodyForIframe: true };
window.basicrumBoomerangConfig = {
	beacon_url: '${ BEACON_URL }', instrument_xhr: false,
	secure_cookie: true, same_site_cookie: 'Strict'
};
${ url === NO_PRELOAD_PAGE ? 'Object.defineProperty( HTMLLinkElement.prototype, "relList", { value: null } );' : '' }
</script>
<script>${ loader }</script>
<script>
${ consent ? 'window.OPT_IN_BASICRUM_LOADER_WRAPPER();' : '' }
window.earlyLoad = {
	started: window.BOOMR.snippetExecuted,
	hasBody: Boolean( document.body ),
	frames: document.querySelectorAll( 'iframe' ).length
};
${ withdraw ? 'window.OPT_OUT_BASICRUM_LOADER_WRAPPER();' : '' }
</script>
</head><body></body></html>`,
			} );
		}

		if ( url === BOOMERANG_URL ) {
			shop.downloads += 1;
			return route.fulfill( { path: BOOMERANG_PATH } );
		}

		if ( url.startsWith( BEACON_URL ) ) {
			shop.beacons.push( parseBeaconParameters( route.request() ) );
			return route.fulfill( { status: 204 } );
		}

		shop.unexpectedRequests.push( url );
		await route.abort( 'blockedbyclient' );
	} );

	return shop;
}

async function visitWithoutPreload( page ) {
	await page.goto( NO_PRELOAD_PAGE );
	expect( await page.evaluate( () => window.earlyLoad ) ).toEqual( {
		started: true, hasBody: false, frames: 0,
	} );
}

for ( const loaderPath of [ ...STANDARD_LOADER_VARIANTS, ...CONSENT_LOADER_VARIANTS ] ) {
	test( `${ path.basename( loaderPath ) } waits for the body and keeps the .co.uk session across loads`, async ( { context, page } ) => {
		const shop = await serveShop( page, loaderPath );
		await visitWithoutPreload( page );
		await expect( page.locator( 'body > iframe#boomr-if' ) ).toHaveCount( 1 );
		await expect.poll( () => shop.beacons.length ).toBe( 1 );
		expect( shop.downloads ).toBe( 1 );

		const first = shop.beacons[ 0 ];
		expect( first.get( 'sv' ) ).toBe( '16' );
		expect( first.get( 'sm' ) ).toBe( 'i' );
		expect( first.get( 'rt.si' ) ).toBeTruthy();
		expect( first.get( 'rt.sl' ) ).toBe( '1' );
		const cookies = await context.cookies( NO_PRELOAD_PAGE );
		expect( cookies.find( ( cookie ) => cookie.name === 'RT' ) ).toMatchObject( {
			domain: '.example.co.uk', secure: true, sameSite: 'Strict',
		} );

		await page.goto( PRELOAD_PAGE );
		const secondBeacon = () => shop.beacons.find( ( beacon ) => beacon.get( 'u' ) === PRELOAD_PAGE );
		await expect.poll( secondBeacon ).toBeDefined();
		const second = secondBeacon();
		expect( second.get( 'sm' ) ).toBe( 'p' );
		expect( second.get( 'rt.si' ) ).toBe( first.get( 'rt.si' ) );
		expect( second.get( 'rt.sl' ) ).toBe( '2' );
		expect( shop.unexpectedRequests ).toEqual( [] );
	} );

	test( `${ path.basename( loaderPath ) } falls back only once after a failed preload`, async ( { page } ) => {
		const shop = await serveShop( page, loaderPath );
		await page.route( BOOMERANG_URL, ( route ) => route.abort(), { times: 1 } );
		await page.goto( PRELOAD_PAGE );

		await expect( page.locator( 'body > iframe#boomr-if' ) ).toHaveCount( 1 );
		await page.locator( 'link[rel="preload"]' ).dispatchEvent( 'error' );
		await expect( page.locator( 'iframe' ) ).toHaveCount( 1 );
		await expect.poll( () => shop.beacons.length ).toBe( 1 );
		expect( shop.beacons[ 0 ].get( 'sm' ) ).toBe( 'if' );
		expect( shop.downloads ).toBe( 1 );
		expect( shop.unexpectedRequests ).toEqual( [] );
	} );
}

for ( const loaderPath of CONSENT_LOADER_VARIANTS ) {
	test( `${ path.basename( loaderPath ) } cancels a pending iframe when consent is withdrawn before the body`, async ( { page } ) => {
		const shop = await serveShop( page, loaderPath, { withdraw: true } );
		await visitWithoutPreload( page );
		await expect( page.locator( 'iframe' ) ).toHaveCount( 0 );
		expect( shop.downloads ).toBe( 0 );
		expect( shop.beacons ).toEqual( [] );
		expect( shop.unexpectedRequests ).toEqual( [] );
	} );
}
