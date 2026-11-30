import type { LayoutServerLoad } from './$types';

// Kiosk mode is the UI on the device's own touchscreen. This is where it's decided, apart from
// the dev-only `?frame` preview in the root layout, so it can move to a build-time or environment setting. For now `?kiosk` turns it on
// and `?kiosk=0` or `?kiosk=false` turns it off. A cookie remembers the choice, because
// links don't carry query parameters.
export const load: LayoutServerLoad = ({ url, cookies }) => {
	// The touchscreen's 12- or 24-hour setting, '12' or '24', if one has been chosen
	const clock = cookies.get('clock');
	const param = url.searchParams.get('kiosk');
	if (param === null) return { kiosk: cookies.get('kiosk') === '1', clock };

	const kiosk = param !== '0' && param !== 'false';
	cookies.set('kiosk', kiosk ? '1' : '0', {
		path: '/',
		// The device serves plain HTTP on the LAN
		secure: false,
		maxAge: 60 * 60 * 24 * 365
	});
	return { kiosk, clock };
};
