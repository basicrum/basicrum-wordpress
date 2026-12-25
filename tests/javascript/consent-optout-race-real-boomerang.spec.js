const path = require( 'node:path' );
const { test, expect } = require( '@playwright/test' );
const {
	BOOMERANG_PATH,
	BOOMERANG_URL,
	CONSENT_LOADER_VARIANTS,
	createLoaderHarness,
	parseBeaconParameters,
} = require( './fixtures/browser' );

const BEACON_URL = 'https://collector.basicrum.test/beacon';

// How long to watch for a beacon after the real bundle has executed before
// concluding that none will be sent.
const BEACON_SILENCE_MS = 1500;

/**
 * Install routes that serve the REAL bundled Boomerang build through a gate
 * the test controls, and capture beacons to the configured collector. Routes
 * registered after the harness route take precedence, so the harness never
 * blocks these requests.
 *
 * @param {import('@playwright/test').Page} page Playwright page.
 * @return {Promise<object>} Gate controls and captured beacons.
 */
async function installGatedRealBoomerang( page ) {
	let releaseBoomerang;
	const boomerangReleased = new Promise( ( resolve ) => {
		releaseBoomerang = resolve;
	} );
	let boomerangRequested;
	const boomerangRequestInFlight = new Promise( ( resolve ) => {
		boomerangRequested = resolve;
	} );
	const beacons = [];

	await page.route( `${ BEACON_URL }*`, async ( route ) => {
		beacons.push( parseBeaconParameters( route.request() ) );
		await route.fulfill( {
			status: 204,
			headers: { 'access-control-allow-origin': '*' },
			body: '',
		} );
	} );

	await page.route( BOOMERANG_URL, async ( route ) => {
		boomerangRequested();
		await boomerangReleased;
		await route.fulfill( {
			status: 200,
			contentType: 'application/javascript; charset=utf-8',
			path: BOOMERANG_PATH,
		} );
	} );

	return {
		boomerangRequestInFlight,
		releaseBoomerang,
		beacons,
	};
}

// Use fixed browser values so these assertions do not depend on the host device.
async function observeClientHints( page ) {
	await page.evaluate( () => {
		window.__clientHintRequests = [];
		Object.defineProperty( navigator, 'userAgentData', {
			value: {
				async getHighEntropyValues( hints ) {
					window.__clientHintRequests.push( [ ...hints ].sort() );
					return { architecture: 'arm', model: 'Test phone', platformVersion: '14.0.0' };
				},
			},
		} );
	} );
	return () => page.evaluate( () => window.__clientHintRequests );
}

/**
 * Mirror the inline configuration that Assets.php prints before the loader.
 *
 * @param {import('@playwright/test').Page} page Playwright page.
 */
async function injectInlineConfig( page ) {
	await page.evaluate( ( beaconUrl ) => {
		window.basicrumBoomerangConfig = {
			beacon_url: beaconUrl,
			instrument_xhr: false,
			Continuity: { enabled: true },
			secure_cookie: true,
			same_site_cookie: 'Strict',
		};
	}, BEACON_URL );
}

/**
 * Wait until the real bundle has executed in the page.
 *
 * @param {import('@playwright/test').Page} page Playwright page.
 */
async function waitForRealBoomerang( page ) {
	await expect
		.poll( () => page.evaluate( () => window.BOOMR && window.BOOMR.version ) )
		.toBe( '1.850.60+basicrum.4' );
}

for ( const loaderPath of CONSENT_LOADER_VARIANTS ) {
	test.describe( `Real bundled Boomerang with ${ path.basename( loaderPath ) }`, () => {
		test( 'granted consent initializes the real bundle: cookie set and beacon sent', async ( { context, page } ) => {
			const harness = await createLoaderHarness( page );
			const gate = await installGatedRealBoomerang( page );

			await harness.load( loaderPath );
			await injectInlineConfig( page );

			await page.evaluate( () => window.OPT_IN_BASICRUM_LOADER_WRAPPER() );
			await gate.boomerangRequestInFlight;
			gate.releaseBoomerang();
			await waitForRealBoomerang( page );

			// Positive control proving the instrument: the real bundle, given
			// an intact config, initializes, sets its RT cookie, and beacons.
			await expect.poll( () => gate.beacons.length, { timeout: 10000 } ).toBeGreaterThan( 0 );
			const cookies = await context.cookies( harness.pageUrl );
			expect( cookies.find( ( cookie ) => 'RT' === cookie.name ) ).toMatchObject( {
				secure: true,
				sameSite: 'Strict',
			} );
		} );

		test( 'withdrawal during download prevents cookies, Client Hints and beacons', async ( { context, page } ) => {
			const harness = await createLoaderHarness( page );
			const gate = await installGatedRealBoomerang( page );
			const hintRequests = await observeClientHints( page );

			await harness.load( loaderPath );
			await injectInlineConfig( page );

			// 1. Consent granted: the loader starts the real download.
			await page.evaluate( () => window.OPT_IN_BASICRUM_LOADER_WRAPPER() );
			await gate.boomerangRequestInFlight;

			// 2. Consent withdrawn while the real bundle is still in transit.
			await page.evaluate( () => window.OPT_OUT_BASICRUM_LOADER_WRAPPER() );

			// 3. The real bundle arrives and executes anyway.
			gate.releaseBoomerang();
			await waitForRealBoomerang( page );

			// The bundle executed but must not have initialized: its config
			// bootstrap saw the neutralized config, so no cookie and no beacon.
			await page.waitForTimeout( BEACON_SILENCE_MS );
			expect( gate.beacons ).toHaveLength( 0 );
			expect( await hintRequests() ).toEqual( [] );
			const cookies = await context.cookies( harness.pageUrl );
			expect( cookies.some( ( cookie ) => [ 'RT', 'BA' ].includes( cookie.name ) ) ).toBe( false );
			expect( await page.evaluate( () => window.basicrumBoomerangConfig ) ).toBeNull();
		} );

		test( 'Boomerang requests and sends Client Hints only after the site\'s consent tool changes monitoring from denied to allowed', async ( { context, page } ) => {
			const harness = await createLoaderHarness( page );
			const gate = await installGatedRealBoomerang( page );
			const hintRequests = await observeClientHints( page );

			await injectInlineConfig( page );
			await harness.load( loaderPath );

			// Fail-closed adapters report deny before the visitor decides.
			await page.evaluate( () => window.OPT_OUT_BASICRUM_LOADER_WRAPPER() );
			expect( await hintRequests() ).toEqual( [] );

			// The visitor accepts moments later on the same page.
			await page.evaluate( () => window.OPT_IN_BASICRUM_LOADER_WRAPPER() );
			await gate.boomerangRequestInFlight;
			gate.releaseBoomerang();
			await waitForRealBoomerang( page );

			await expect.poll( () => gate.beacons.length, { timeout: 10000 } ).toBeGreaterThan( 0 );
			expect( await hintRequests() ).toEqual( [ [ 'architecture', 'model', 'platformVersion' ] ] );
			expect( Object.fromEntries( gate.beacons[ 0 ] ) ).toMatchObject( {
				'ua.arch': 'arm',
				'ua.model': 'Test phone',
				'ua.pltv': '14.0.0',
			} );
			const cookies = await context.cookies( harness.pageUrl );
			expect( cookies.some( ( cookie ) => 'RT' === cookie.name ) ).toBe( true );
		} );
	} );
}
