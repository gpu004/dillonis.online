import { isInternal, menu } from './menu-data';
import { projects } from './project-data';

const ownDeviceKey = 'own-device';

/** Outbound links by address. Opening a page of this site is already a page view. */
const linkNames = new Map<string, string>([
	...menu
		.filter(({ href }) => !isInternal(href))
		.map(({ href, id }) => [href, id] as const),
	...projects.flatMap(({ name, links }) =>
		links.map(({ label, url }) => [url, `${name} ${label}`] as const)
	)
]);

/**
 * Visiting `/?me` stops counting this browser, and `/?me=off` counts it again.
 * The choice is stored, so each device needs only one visit.
 */
function isOwnDevice(): boolean {
	try {
		const url = new URL(window.location.href);
		const me = url.searchParams.get('me');
		if (me !== null) {
			if (me === 'off') {
				localStorage.removeItem(ownDeviceKey);
			} else {
				localStorage.setItem(ownDeviceKey, 'true');
			}
			url.searchParams.delete('me');
			window.history.replaceState(window.history.state, '', url);
			window.alert(
				me === 'off'
					? 'Visits from this browser are counted again.'
					: 'Visits from this browser are no longer counted.'
			);
		}
		return localStorage.getItem(ownDeviceKey) !== null;
	} catch {
		// Storage can be blocked. Count the visit as usual.
		return false;
	}
}

async function loadPostHog() {
	const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim();
	const host = import.meta.env.VITE_POSTHOG_HOST?.trim();

	if (!import.meta.env.PROD || !token || !host || isOwnDevice()) {
		return null;
	}

	try {
		const { default: posthog } =
			await import('posthog-js/dist/module.no-external');
		posthog.init(token, {
			api_host: host,
			capture_pageview: 'history_change',
			capture_pageleave: false,
			autocapture: false,
			disable_session_recording: true,
			disable_surveys: true,
			advanced_disable_flags: true,
			person_profiles: 'never',
			persistence: 'localStorage'
		});
		return posthog;
	} catch {
		// Analytics should never prevent the page from working.
		return null;
	}
}

let client: ReturnType<typeof loadPostHog> | undefined;

/** Records that a visitor opened an outbound link. */
export function trackLink(href: string) {
	const link = linkNames.get(href);
	if (link) {
		void client?.then((posthog) => posthog?.capture('link_opened', { link }));
	}
}

export function startPostHog() {
	client = loadPostHog();

	for (const link of document.querySelectorAll('a')) {
		const onOpen = ({ button }: MouseEvent) => {
			// A right click also fires auxclick, but opens nothing.
			if (button !== 2) {
				trackLink(link.getAttribute('href') ?? '');
			}
		};
		link.addEventListener('click', onOpen);
		link.addEventListener('auxclick', onOpen);
	}
}
