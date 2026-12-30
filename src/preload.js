/*!
 * SPDX-FileCopyrightText: 2022 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const {
	contextBridge,
	ipcRenderer,
} = require('electron')
const { license, bugs, repository } = require('../package.json')

const packageInfo = {
	license,
	bugs,
	repository: repository.url,
}

/**
 * @global
 */
const TALK_DESKTOP = {
	/**
	 * Subset of package.json meta-data
	 *
	 * @type {typeof packageInfo} packageInfo
	 */
	packageInfo,
	/**
	 * Build a title for the window from base (product name) and release channel
	 *
	 * @param {string} [title] - Window title if any
	 * @return {Promise<string>} - Full window title with base and release channel
	 */
	buildTitle: (title) => ipcRenderer.invoke('app:buildTitle', title),
	/**
	 * Quit the application
	 */
	quit: () => ipcRenderer.send('app:quit'),
	/**
	 * Get system information such as OS version or installation properties
	 *
	 * @return {Promise<import('./app/system.utils.ts').OsVersion>}
	 */
	getSystemInfo: () => ipcRenderer.invoke('app:getSystemInfo'),
	/**
	 * Get system locale and preferred language
	 *
	 * @return {Promise<{ locale: string, language: string }>}
	 */
	getSystemL10n: () => ipcRenderer.invoke('app:getSystemL10n'),
	/**
	 * Get available spell checker languages
	 *
	 * @return {Promise<string[]>}
	 */
	getAvailableSpellCheckerLanguages: () => ipcRenderer.invoke('app:getAvailableSpellCheckerLanguages'),
	/**
	 * Get whether (prefers-contrast: more) should match
	 *
	 * @return {boolean} - whether (prefers-contrast: more) should match
	 */
	getPrefersContrastMore: () => ipcRenderer.sendSync('app:prefersContrastMore:get'),
	/**
	 * Subscribe on (prefers-contrast: more) change
	 *
	 * @param {(value: boolean) => void} callback - Callback to be called when (prefers-contrast: more) changes
	 * @return {() => void} - Unsubscribe
	 */
	onPrefersContrastMoreChange: (callback) => {
		const handler = (event, value) => callback(value)
		ipcRenderer.on('app:prefersContrastMore:change', handler)
		return () => ipcRenderer.removeListener('app:prefersContrastMore:change', handler)
	},
	/**
	 * Enable web request intercepting
	 *
	 * @type {typeof import('./app/webRequestInterceptor').enableWebRequestInterceptor}
	 */
	enableWebRequestInterceptor: (...args) => ipcRenderer.invoke('app:enableWebRequestInterceptor', ...args),
	/**
	 * Disable web request intercepting
	 *
	 * @type {typeof import('./app/webRequestInterceptor').disableWebRequestInterceptor}
	 */
	disableWebRequestInterceptor: (...args) => ipcRenderer.invoke('app:disableWebRequestInterceptor', ...args),
	/**
	 * Set or remove notifications badge
	 *
	 * @param {number} [count] - Count of notification or 0 to disable
	 * @return {Promise<void>}
	 */
	setBadgeCount: (count) => ipcRenderer.invoke('app:setBadgeCount', count),
	/**
	 * Start or stop flashing (on Windows) or bouncing (on Mac) of app icon
	 *
	 * @param {boolean} shouldFlash - True to enable, false to disable
	 */
	flashAppIcon: (shouldFlash) => ipcRenderer.send('talk:flashAppIcon', shouldFlash),
	/**
	 * Get available desktop capture sources: screens and windows
	 *
	 * @return {Promise<{ id: string, name: string, icon?: string }[]|null>}
	 */
	getDesktopCapturerSources: () => ipcRenderer.invoke('app:getDesktopCapturerSources'),
	/**
	 * Relaunch an entire application
	 */
	relaunch: () => ipcRenderer.send('app:relaunch'),
	/**
	 * Relaunch the main window without relaunching an entire application
	 */
	relaunchWindow: () => ipcRenderer.send('app:relaunchWindow'),
	/**
	 * Get an application config value by key
	 *
	 * @param {string} [key] - Config key
	 * @return {Promise<Record<string, unknown> | unknown>}
	 */
	getAppConfig: (key) => ipcRenderer.invoke('app:config:get', key),
	/**
	 * Set an application config value by key
	 *
	 * @param {string} key - Config key
	 * @param {any} [value] - Config value
	 * @return {Promise<void>}
	 */
	setAppConfig: (key, value) => ipcRenderer.invoke('app:config:set', key, value),
	/**
	 * Listen for changes in the application config
	 *
	 * @param {(event: import('electron').IpcRedererEvent, payload: { key: string, value: unknown, appConfig: import('./app/AppConfig.ts').AppConfig}) => void} callback - Callback
	 */
	onAppConfigChange: (callback) => ipcRenderer.on('app:config:change', callback),
	/**
	 * Show the application config file in the file manager
	 */
	showAppConfigInFolder: () => ipcRenderer.send('app:config:showInFolder'),
	/**
	 * Get launch at startup config
	 *
	 * @return {Promise<boolean>} Launch at startup setting
	 */
	getLaunchAtStartup: () => ipcRenderer.invoke('app:launchAtStartup:get'),
	/**
	 * Set launch at startup config
	 *
	 * @param {boolean} enabled - Whether launch at startup should be enabled
	 */
	setLaunchAtStartup: (enabled) => ipcRenderer.send('app:launchAtStartup:set', enabled),
	/**
	 * Grant a permission requiring a user gesture
	 *
	 * @param {string} id - Button ID to click on
	 */
	grantUserGesturedPermission: (id) => ipcRenderer.send('app:grantUserGesturedPermission', id),
	/**
	 * Trigger download of a URL
	 *
	 * @param {string} url - URL to download
	 * @param {string} [filename] - Filename suggestion for the download
	 */
	downloadURL: (url, filename) => ipcRenderer.send('app:downloadURL', url, filename),
	/**
	 * Open developer tools
	 */
	toggleDevTools: () => ipcRenderer.send('app:toggleDevTools'),
	/**
	 * Invoke app:anything
	 *
	 * @param {...any} args - Arguments
	 */
	invokeAnything: (...args) => ipcRenderer.invoke('app:anything', ...args),
	/**
	 * Open chrome://webrtc-internals
	 */
	openChromeWebRtcInternals: () => ipcRenderer.send('app:openChromeWebRtcInternals'),
	/**
	 * Send appData to main process on restore
	 *
	 * @param {object} appDataDto appData as plain object
	 */
	sendAppData: (appDataDto) => ipcRenderer.send('appData:receive', appDataDto),
	/**
	 * Get appData from main process
	 *
	 * @return {Promise<import('./AppData.js').appData>}
	 */
	getAppData: () => ipcRenderer.invoke('appData:get'),
	/**
	 * Update the session snapshot and report whether the page needs to reload.
	 *
	 * @param {object} data - Refreshed server data
	 * @param {object} previous - Server data used to initialize this page
	 * @return {Promise<boolean>}
	 */
	updateAppData: (data, previous) => ipcRenderer.invoke('appData:update', data, previous),
	/**
	 * Initiate the login flow v2 process
	 *
	 * @param {string} server - Server URL
	 * @return {Promise<string>} Login page URL
	 */
	loginFlowV2Init: (server) => ipcRenderer.invoke('authentication:loginFlowV2:init', server),
	/**
	 * Login via initialized login flow v2: wait for the flow to complete and get the result
	 *
	 * @return {Promise<import('./authentication/loginFlow.utils.ts').Credentials | Error>}
	 */
	loginFlowV2Login: () => ipcRenderer.invoke('authentication:loginFlowV2:login'),
	/**
	 * Open Login Flow v2 landing page in the default web browser
	 */
	loginFlowV2Open: () => ipcRenderer.send('authentication:loginFlowV2:open'),
	/**
	 * Immediately check the login flow v2 status
	 */
	loginFlowV2Refresh: () => ipcRenderer.send('authentication:loginFlowV2:refresh'),
	/**
	 * Abort the login flow v2 process
	 */
	loginFlowV2Abort: () => ipcRenderer.send('authentication:loginFlowV2:abort'),
	/**
	 * Listen for login flow v2 polling state change
	 *
	 * @param {(isPolling: boolean) => void} callback - Login flow v2 polling state change callback
	 * @return {() => void} unsubscribe
	 */
	loginFlowV2OnPollingChange: (callback) => {
		const handler = (event, isPolling) => callback(isPolling)
		ipcRenderer.on('authentication:loginFlowV2:polling:change', handler)
		return () => ipcRenderer.removeListener('authentication:loginFlowV2:polling:change', handler)
	},
	/**
	 * Open main window after logging in
	 *
	 * @param {import('./AppData.js').appData} appData - AppData
	 * @return {Promise<void>}
	 */
	login: (appData) => ipcRenderer.invoke('authentication:login', appData),
	/**
	 * Logout and open accounts window
	 *
	 * @return {Promise<void>}
	 */
	logout: () => ipcRenderer.invoke('authentication:logout'),
	/**
	 * Focus and restore the talk window
	 *
	 * @return {Promise<void>}
	 */
	focusTalk: () => ipcRenderer.invoke('talk:focus'),
	/**
	 * Show the callbox window
	 *
	 * @param {object} params - Callbox parameters
	 */
	showCallbox: (params) => ipcRenderer.send('callbox:show', params),
	/**
	 * Show the help window (aka About)
	 *
	 * @return {Promise<void>}
	 */
	showHelp: () => ipcRenderer.invoke('help:show'),
	/**
	 * Check for a new release
	 *
	 * @return {Promise<import('./githubRelease.service.ts').ReleaseInfo | null>}
	 */
	checkForUpdate: () => ipcRenderer.invoke('app:update:check'),
	/**
	 * Listen for new release availability event
	 *
	 * @param {(releaseInfo: import('./githubRelease.service.ts').ReleaseInfo) => void} callback - Callback
	 * @return {() => void} unsubscribe
	 */
	onUpdateAvailable: (callback) => {
		const handler = (event, releaseInfo) => callback(releaseInfo)
		ipcRenderer.on('app:update:available', handler)
		return () => ipcRenderer.removeListener('app:update:available', handler)
	},
	/**
	 * Show the upgrade window
	 *
	 * @return {Promise<void>}
	 */
	showUpgrade: () => ipcRenderer.invoke('upgrade:show'),
	/**
	 * Accept (or reject) untrusted certificate
	 *
	 * @param {boolean} isAccepted - Is the certificate accepted as trusted
	 */
	acceptCertificate: (isAccepted) => ipcRenderer.send('certificate:accept', isAccepted),
	/**
	 * Verify certificate on a URL
	 *
	 * @param {string} url - URL
	 * @return {Promise<boolean>}
	 */
	verifyCertificate: (url) => ipcRenderer.invoke('certificate:verify', url),
}

// Set global window.TALK_DESKTOP
contextBridge.exposeInMainWorld('TALK_DESKTOP', TALK_DESKTOP)
