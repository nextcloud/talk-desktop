/*!
 * SPDX-FileCopyrightText: 2023 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { appData } from '../app/AppData.js'
import { getAppConfigValue, initAppConfig, setAppConfigValue } from '../shared/appConfig.service.ts'

import '@global-styles/dist/icons.css'

const quitButton = document.querySelector<HTMLButtonElement>('.quit')!
quitButton.addEventListener('click', () => window.TALK_DESKTOP.quit())

if (__CHANNEL__ !== 'stable') {
	document.querySelector<HTMLDivElement>('.footer')!.textContent = __VERSION_TAG__
}

window.systemInfo = await window.TALK_DESKTOP.getSystemInfo()

quitButton.classList.remove('hidden')
if (window.systemInfo.isMac) {
	quitButton.classList.add('quit_mac')
}

appData.restore()

if (appData.credentials) {
	// Init accounts in case this is the first run with the new config
	// TODO: replace with a proper migration when the migration system supports it
	await initAppConfig()
	const accounts = getAppConfigValue('accounts')
	if (!accounts?.length) {
		// @ts-expect-error - appData is not typed yet
		await setAppConfigValue('accounts', [`${appData.credentials.user}@${appData.serverUrl.replace(/^https?:\/\//, '')}`])
	}
}

window.TALK_DESKTOP.sendAppData(appData.toJSON())
