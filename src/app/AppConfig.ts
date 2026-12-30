/*!
 * SPDX-FileCopyrightText: 2024 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { app, webContents } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BUILD_CONFIG } from '../shared/build.config.ts'
import { readManagedConfig } from './managedConfig.service.ts'
import { isMac } from './system.utils.ts'

const APP_CONFIG_FILE_NAME = 'config.json'

// Memoize the path to the application config file
let APP_CONFIG_FILE_PATH: string | null = null

/**
 * Get the path to the application config file
 * - Windows: C:\Users\<username>\AppData\Roaming\Nextcloud Talk\config.json
 * - Linux: ~/.config/Nextcloud Talk/config.json (or $XDG_CONFIG_HOME)
 * - macOS: ~/Library/Application Support/Nextcloud Talk/config.json
 */
export function getAppConfigFilePath() {
	if (!APP_CONFIG_FILE_PATH) {
		APP_CONFIG_FILE_PATH = join(app.getPath('userData'), APP_CONFIG_FILE_NAME)
	}
	return APP_CONFIG_FILE_PATH
}

/**
 * Application level config. Applied to all accounts and persist on re-login.
 * Stored in the application data directory.
 */
export type AppConfig = {
	// ----------------
	// Internal
	// ----------------

	/**
	 * Last application version when the app was running
	 */
	lastAppVersion?: string

	/**
	 * List of the accounts in the app in the {user}@{server} or {server} format,
	 * E.g. nextcloud.tld, alice@nextcloud.tld, bob@company.tld@company.tld/nextcloud.
	 * Currently only the first element is used for login suggestion, populated from the last used accounts or manually set.
	 * This config is to be extended with complete multi-account support.
	 */
	accounts?: string[]

	/**
	 * Directory of the last saved download, used as the default for the next save dialog
	 */
	lastDownloadDirectory?: string

	// ----------------
	// General settings
	// ----------------

	/**
	 * Whether to launch the application at startup in background (without opening the window).
	 * Default: true
	 */
	launchAtStartupInBackground: boolean
	/**
	 * Release channel to check for updates.
	 * Default: 'beta' when running a beta or dev build, 'stable' otherwise.
	 */
	releaseChannel: 'stable' | 'beta'
	/**
	 * Whether to skip update check completely as a feature.
	 * Default: false
	 */
	skipUpdateCheck: boolean

	// -------------------
	// Appearance settings
	// -------------------

	/**
	 * Color scheme (dark mode).
	 * Default: 'default' to follow the system settings.
	 */
	theme: 'default' | 'dark' | 'light'
	/**
	 * Contrast preferences: whether to follow the system settings, enable (enforce) or disable (suppress) high contrast.
	 * Default: 'default'.
	 */
	highContrast: 'default' | 'enabled' | 'disabled'
	/**
	 * Whether to enable the dyslexic font (OpenDyslexic) for better readability.
	 * Default: false
	 */
	dyslexicFont: boolean
	/**
	 * Whether to use a custom title bar or the system default.
	 * Default: false.
	 * Not available on Linux on Wayland
	 */
	systemTitleBar: boolean
	/**
	 * Whether to use a monochrome tray icon.
	 * Default: true on macOS, false otherwise.
	 */
	monochromeTrayIcon: boolean
	/**
	 * Zoom factor of the application.
	 * Default: 1.
	 */
	zoomFactor: number
	/**
	 * Whether to enable spell checking in the app.
	 * Default: true.
	 */
	enableSpellCheck: boolean
	/**
	 * List of languages to use for spell checking in addition to the system language.
	 * Default: [], use system preferences
	 */
	spellCheckLanguages: string[]

	// ----------------
	// Privacy settings
	// ----------------

	// Nothing yet...

	// ----------------------
	// Notifications settings
	// ----------------------

	/**
	 * Whether to play a sound when a chat notification is received.
	 * Same as notifications.sound_notification initial state.
	 * - 'always': always play sound
	 * - 'respect-dnd': play sound only if user status is not Do-Not-Disturb [default]
	 * - 'never': disable notification sound
	 */
	playSoundChat: 'always' | 'respect-dnd' | 'never'
	/**
	 * Whether to play a sound when a call notification is received.
	 * Same as notifications.sound_talk initial state.
	 * - 'always': always play sound
	 * - 'respect-dnd': play sound only if user status is not Do-Not-Disturb [default]
	 * - 'never': disable notification sound
	 */
	playSoundCall: 'always' | 'respect-dnd' | 'never'
	/**
	 * Whether to show a popup when a call notification is received.
	 * - 'always': always show the popup
	 * - 'respect-dnd': show the popup only if user status is not Do-Not-Disturb [default]
	 * - 'never': disable the call popup
	 */
	enableCallbox: 'always' | 'respect-dnd' | 'never'
	/**
	 * Whether to play ring sound on secondary speaker when a call notification is received.
	 */
	secondarySpeaker: boolean
	/**
	 * Device ID of secondary speaker output device.
	 */
	secondarySpeakerDevice: string | null
	/**
	 * Untrusted certificates by host that the user approved to trust
	 */
	trustedCertificates: {
		[hostname: string]: {
			/** Certificate's fingerprint */
			fingerprint: string
		}
	}
}

export type AppConfigKey = keyof AppConfig

/**
 * Default App Config
 */
const defaultAppConfig: AppConfig = {
	accounts: [],
	launchAtStartupInBackground: true,
	releaseChannel: __CHANNEL__ === 'stable' ? 'stable' : 'beta',
	skipUpdateCheck: false,
	theme: 'default',
	highContrast: 'default',
	dyslexicFont: false,
	systemTitleBar: false,
	monochromeTrayIcon: isMac,
	zoomFactor: 1,
	enableSpellCheck: true,
	spellCheckLanguages: [],
	playSoundChat: 'respect-dnd',
	playSoundCall: 'respect-dnd',
	enableCallbox: 'respect-dnd',
	secondarySpeaker: false,
	secondarySpeakerDevice: null,
	trustedCertificates: {},
}

/**
 * Admin-managed App Config.
 * Overrides the default config if set.
 */
const managedAppConfig = readManagedConfig()

/**
 * Enforced App Config.
 * Overrides any config value if set, including user defined or managed, cannot be changed.
 */
const enforcedAppConfig: Partial<AppConfig> = {
	...(BUILD_CONFIG.isBranded ? { skipUpdateCheck: true } : {}),
}

/** Local cache of the config file mixed with the default values */
const appConfig: Partial<AppConfig> = {}
/** Whether the application config has been read from the config file and ready to use */
let initialized = false
/**
 * Listeners for application config changes
 */
const appConfigChangeListeners: { [K in AppConfigKey]?: Set<(value: AppConfig[K]) => void> } = {}

/**
 * Read the application config from the file
 */
async function readAppConfigFile(): Promise<Partial<AppConfig>> {
	try {
		const content = await readFile(getAppConfigFilePath(), 'utf-8')
		return JSON.parse(content) as Partial<AppConfig>
	} catch (error) {
		if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
			console.error('Failed to read the application config file', error)
		}
		// No file or invalid file - no custom config
		return {}
	}
}

/**
 * Write the application config to the config file
 *
 * @param config - The config to write
 */
async function writeAppConfigFile(config: Partial<AppConfig>) {
	try {
		// Format for readability
		const content = JSON.stringify(config, null, 2)
		await writeFile(getAppConfigFilePath(), content)
	} catch (error) {
		console.error('Failed to write the application config file', error)
		throw error
	}
}

/**
 * Load the application config into the application memory
 */
export async function loadAppConfig() {
	const config = await readAppConfigFile()
	Object.assign(appConfig, config)
	initialized = true
}

export function getAppConfig(): AppConfig
export function getAppConfig<T extends AppConfigKey>(key?: T): AppConfig[T]
/**
 * Get an application config value
 *
 * @param key - The config key to get
 * @return - If key is provided, the value of the key. Otherwise, the full config
 */
export function getAppConfig<T extends AppConfigKey>(key?: T): AppConfig | AppConfig[T] {
	if (!initialized) {
		throw new Error('The application config is not initialized yet')
	}

	const config = {
		...defaultAppConfig,
		...managedAppConfig,
		...appConfig,
		// Merge accounts arrays
		// TODO: add config merge utility when there are more mergeable config values
		accounts: [
			...defaultAppConfig.accounts ?? [],
			...managedAppConfig.accounts ?? [],
			...appConfig.accounts ?? [],
		],
		...enforcedAppConfig,
	}

	if (key) {
		return config[key]
	}

	return config
}

/**
 * Set an application config value
 *
 * @param key - Settings key to set
 * @param value - Value to set or undefined to reset to the default value
 */
export function setAppConfig<K extends AppConfigKey>(key: K, value?: AppConfig[K]) {
	// Ignore if no change
	if (appConfig[key] === value) {
		return
	}

	if (value !== undefined) {
		appConfig[key] = value
	} else {
		delete appConfig[key]
		value = getAppConfig(key)
	}

	for (const contents of webContents.getAllWebContents()) {
		contents.send('app:config:change', { key, value, appConfig })
	}

	for (const listener of appConfigChangeListeners[key] ?? []) {
		listener(value)
	}

	writeAppConfigFile(appConfig)
}

/**
 * Listen to application config changes
 *
 * @param key - The config key to listen to
 * @param callback - The callback to call when the config changes
 */
export function onAppConfigChange<K extends AppConfigKey>(key: K, callback: (value: AppConfig[K]) => void) {
	if (!appConfigChangeListeners[key]) {
		appConfigChangeListeners[key] = new Set([])
	}
	appConfigChangeListeners[key].add(callback)
}
