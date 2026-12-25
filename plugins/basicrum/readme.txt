=== Basicrum - Real User Monitoring ===
Contributors: basicrum, rawbird
Tags: analytics, performance, rum, real-user-monitoring, web-vitals
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.0.11
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Privacy-first Real User Monitoring with consent-controlled loading, page types, and Web Vitals.

== Description ==

Basicrum connects WordPress to a hosted or self-hosted Basicrum collector. It uses the bundled open source Boomerang library to measure how real visitors experience your site.

**Join the free public beta of hosted Basicrum.** [Sign up for the hosted service](https://www.basicrum.com/signup) to get started with Real User Monitoring on your site.

**Prefer to self-host?** [Run the Basicrum single-server community edition](https://github.com/basicrum/basicrum-single-instance-community) on your own server. Whichever option you choose, enter its Beacon URL and Brum Site ID in the plugin.

Basicrum supports two monitoring modes:

* **Monitor without consent** - Start monitoring without waiting for a consent decision. Use this only when you have determined that prior consent is not required for your site.
* **Require consent before monitoring (recommended)** - Keep monitoring off until an external consent tool reports that the visitor has allowed it. This privacy-first mode is the default for new installations.

Basicrum does not display a consent popup or determine your legal basis. Site owners remain responsible for configuring consent where required and publishing an accurate privacy notice.

**Features:**

* **Real User Monitoring** - Measure page loads, resources, interactions, and Core Web Vitals.
* **WordPress and WooCommerce Page Types** - Tag beacons with the current page type.
* **Consent-Controlled Loading** - Connect automatically through WP Consent API, Borlabs Cookie, or CookieYes, or use manual callbacks for another tool.
* **Privacy Controls** - Optionally remove URL query strings and exclude logged-in administrators.
* **Loading Controls** - Choose the script position and an optional post-load beacon delay.
* **Optimization Compatibility** - Exclude Basicrum scripts from selected optimization features in popular caching plugins.

Visit [basicrum.com](https://www.basicrum.com/) for more information about the Basicrum platform.

== Installation ==

1. Install and activate Basicrum.
2. Open **Basicrum** in the WordPress admin sidebar.
3. Check **Enable Basicrum** to unlock its settings.
4. Enter your collector's Beacon URL and matching Brum Site ID.
5. Review the Visitor Consent and Consent Tool Connection settings.
6. Save Changes.

== Screenshots ==

1. Configure monitoring, the collector connection, administrator tracking, and query-string protection.
2. Use the recommended automatic connection with WP Consent API and review provider detection.
3. Connect a custom consent tool with the manual opt-in and opt-out callbacks and packaged adapters.
4. Configure beacon timing, script position, and development-only HTTP behavior.

== Frequently Asked Questions ==

= What do I need to use Basicrum? =

You need a Basicrum collector endpoint and its matching Brum Site ID. [Join the free hosted public beta](https://www.basicrum.com/signup) or [self-host the single-server community edition](https://github.com/basicrum/basicrum-single-instance-community).

= Does Basicrum make my site compliant with privacy laws? =

No. Basicrum provides consent-controlled loading and editable text for the WordPress Privacy Policy Guide, but it does not determine your legal basis, display a consent popup, or configure your privacy notice.

= How do I connect my consent or cookie tool? =

The recommended mode keeps monitoring off until your consent tool reports an allow decision on each page. Automatic connection supports WP Consent API, Borlabs Cookie 3.2+, and CookieYes 3.x. If Basicrum cannot choose one safely, monitoring remains off.

For another tool, choose **Manual callbacks** and use one of the copy-ready integrations in the settings page. Basicrum does not store its own consent choice. Always test both allow and deny decisions.

= Does Basicrum send URL query strings? =

By default, page and resource URLs may include complete query strings. Enable **Strip Query Strings** to replace them with `?qs-redacted` before sending beacons. URL paths are still collected.

= Does Basicrum set cookies? =

When monitoring runs, Boomerang sets a first-party `RT` cookie at path `/`. It contains a random session identifier that links page views, uses a 30-minute session window, and has a rolling seven-day expiry. It uses `SameSite=Strict` and is marked `Secure` on HTTPS sites. The opt-out callback removes `RT` and any legacy `BA` cookie.

= Does it work with WooCommerce? =

Yes. Basicrum detects `shop`, `product`, `product_category`, `cart`, `checkout`, `checkout_payment`, `checkout_success`, and `account`. Standard WordPress values include `home`, `post`, `page`, `custom_post`, `category_archive`, `tag_archive`, `taxonomy_archive`, `author_archive`, `date_archive`, `archive`, `search`, and `404`.

= Why is no data arriving? =

Test in a private window because administrator tracking is disabled by default. Confirm that monitoring is enabled, the Beacon URL and Brum Site ID are valid, and the consent connection reports an active decision. Check the browser network panel for a request to your Beacon URL. After changing or disabling Basicrum, purge page and CDN caches so they do not serve old HTML.

= Can I use an HTTP beacon URL during local development? =

HTTP beacon URLs are upgraded to HTTPS by default. For local testing only, select **Developer Settings > HTTP Strictness > Allow HTTP beacon URLs**. Do not enable this on a production site.

= What happens when I disable or uninstall Basicrum? =

Disabling monitoring or deactivating the plugin stops new script injection, but cached pages may continue serving old markup until caches expire or are purged. Deactivation keeps your settings. Uninstall removes Basicrum settings from the current site; it does not delete data already stored by a remote collector. On multisite, configure and remove settings for each site separately.

== External services ==

When monitoring runs, the browser sends performance beacons to the administrator-configured Beacon URL. In the default consent-controlled mode, this starts only after the site's consent tool reports an allow decision.

Beacons may include page, navigation, referrer, and resource URLs; query strings unless redaction is enabled; timing and page-type data; interaction counts and timestamps; pointer coordinates and element selectors where available; screen, browser, device, network, memory, DOM, and browser-storage size information; the Brum Site ID; and the random `RT` session identifier. Keystroke values and browser-storage contents are not collected. The collector also observes the IP address and user agent carried by the HTTP request.

Boomerang requests User-Agent Client Hints by default when monitoring runs. Beacons may include the CPU architecture, device model, and operating system version if the browser provides them.

Beacons go only to the configured endpoint. The plugin does not contact basicrum.com unless the administrator configures a hosted Basicrum collector URL. Basicrum does not store visitor beacon data in the WordPress database.

The collector may be hosted or self-hosted. Its operator determines retention, access, deletion, hosting, and transfer arrangements, and publishes the terms and privacy notice that apply. Review them before enabling monitoring.

For the Basicrum hosted public beta, see the [Basicrum platform](https://www.basicrum.com/), [Public Beta Terms](https://www.basicrum.com/beta-terms), and [Public Beta Privacy Notice](https://www.basicrum.com/beta-privacy) before you point the plugin at the hosted collector.

== Third-party software ==

The Basicrum WordPress plugin uses the GNU General Public License version 2 or later. Boomerang 1.850.60+basicrum.4 and loader snippet v16 retain the BSD license of [Akamai Boomerang](https://github.com/akamai/boomerang). The [library source](https://github.com/basicrum/boomerang/tree/08b6fba87223e7050bb352c6282b0c3b89dc6de3) and [shared loaders](https://github.com/basicrum/basicrum-magento-2/tree/7b3d5a48cc230d779b18dad1dd5b1e1cb0a96aa0/view/frontend/web/js/loaders) are available on GitHub. See [THIRD-PARTY-NOTICES.txt](https://github.com/basicrum/basicrum-wordpress/blob/main/plugins/basicrum/THIRD-PARTY-NOTICES.txt) for licenses, build instructions and the bundle checksum.

== Support ==

Use the Support tab on WordPress.org, open a [GitHub issue](https://github.com/basicrum/basicrum-wordpress/issues), or contact Basicrum through [basicrum.com](https://www.basicrum.com/contact/).

== Changelog ==

= 0.0.11 =
* Updated Boomerang to `1.850.60+basicrum.4` to preserve the referring page URL after link clicks while respecting the Strip Query Strings setting.
* Enabled User-Agent Client Hints by default when monitoring runs. Updated the WordPress Privacy Policy Guide to describe the additional device information.

= 0.0.10 =
* Fixed a session tracking issue that could split one visit into multiple sessions on domains such as `shop.example.co.uk`.
* Fixed a delayed page-load beacon that could still fire after consent withdrawal.
* Fixed a PHP 8.5 deprecation notice when Basicrum could not automatically select a consent adapter.
* Updated both Boomerang loaders to v16 so fallback iframes wait for the page body, even when an optimizer moves scripts into the header.
* Updated Boomerang to `1.850.60+basicrum.3` for more detailed Interaction to Next Paint (INP) measurements.
* Verified WordPress 7.2 compatibility on PHP 8.4 and PHP 8.5.

= 0.0.9 =
* Updated development and test dependencies, aligned licensing metadata for WordPress.org submission, and synchronized Playwright test images.

= 0.0.8 =
* First public release with consent-controlled monitoring, WordPress and WooCommerce page types, query-string redaction, privacy-policy guidance, and caching-plugin exclusions.

== Upgrade Notice ==

= 0.0.11 =
Monitoring now requests User-Agent Client Hints by default. Review your privacy notice and clear page and CDN caches after updating.

= 0.0.10 =
Fixes split sessions and cancels delayed beacons on consent withdrawal. Clear page and CDN caches after updating. Custom scripts should use window.basicrumBoomerangConfig with a lowercase r in basicrum.
