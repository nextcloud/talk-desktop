/*!
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { isDeepStrictEqual } from 'node:util'

/**
 * @param {object} data - Server data
 * @return {object} Capabilities and account settings applied during page setup
 */
function getPageData(data) {
	const { capabilities, userMetadata } = data
	return {
		capabilities,
		language: userMetadata.language,
		locale: userMetadata.locale,
		displayName: userMetadata.displayname ?? userMetadata['display-name'],
		groups: userMetadata.groups,
	}
}

/**
 * Update the main process snapshot.
 *
 * @param {import('./AppData.js').AppData} appData - Current session
 * @param {object} data - Refreshed server data
 * @param {object} previous - Server data used to initialize the requesting page
 * @return {boolean} Whether the requesting page needs to reload
 */
export function updateAppData(appData, data, previous) {
	appData.serverData = data
	return !isDeepStrictEqual(getPageData(previous), getPageData(data))
}
