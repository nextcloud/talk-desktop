/**
 * SPDX-FileCopyrightText: 2022 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const { BrowserWindow } = require('electron')
const { setupTray } = require('../app/app.tray.js')
const { getAppConfig } = require('../app/AppConfig.ts')
const { applyBackForwardNavigation } = require('../app/applyBackForwardNavigation.ts')
const { applyContextMenu } = require('../app/applyContextMenu.js')
const { applyDownloadHandler } = require('../app/downloads.ts')
const { applyExternalLinkHandler } = require('../app/externalLinkHandlers.ts')
const { getScaledTitleBar, getScaledWindowMinSize, getScaledWindowSize, applyZoom, buildTitle, getWindowUrl } = require('../app/utils.ts')
const { applyWheelZoom } = require('../app/zoom.service.ts')
const { applyScreenAccessRestart, takeCallRouteToRestore } = require('../screensharing/screenAccessRestart.service.ts')
const { BUILD_CONFIG } = require('../shared/build.config.ts')
const { getBrowserWindowIcon } = require('../shared/icons.utils.js')

/**
 * @return {import('electron').BrowserWindow}
 */
function createTalkWindow() {
	const zoomFactor = getAppConfig('zoomFactor')

	const talkWindowOptions = {
		title: buildTitle(),
		...getScaledWindowMinSize({
			minWidth: 600,
			minHeight: 400,
		}),
		backgroundColor: BUILD_CONFIG.backgroundColor,
		autoHideMenuBar: true,
		webPreferences: {
			preload: TALK_DESKTOP__WINDOW_TALK_PRELOAD_WEBPACK_ENTRY,
			zoomFactor,
		},
		icon: getBrowserWindowIcon(),
		...getScaledTitleBar(),
	}

	const window = new BrowserWindow({
		...talkWindowOptions,
		...getScaledWindowSize({
			width: 1400,
			height: 900,
		}),
		name: 'talk-primary',
		windowStatePersistence: true,
		show: false,
	})

	// TODO: return it on release
	/*
	if (process.env.NODE_ENV === 'production') {
		window.removeMenu()
	}
	 */

	applyExternalLinkHandler(window, {
		...talkWindowOptions,
		...getScaledWindowSize({
			width: 800,
			height: 600,
		}),
		// Window state is only saved for the primary window
		// TODO: consider saving state per conversation
		// Saving the same state for all the secondary windows at once is not possible in Electron
		windowStatePersistence: false,
	})

	applyContextMenu(window)
	applyDownloadHandler(window)
	applyWheelZoom(window)
	applyZoom(window)
	applyBackForwardNavigation(window)
	applyScreenAccessRestart(window)

	setupTray(window)

	window.loadURL(getWindowUrl('talk') + '#' + (takeCallRouteToRestore() ?? '/apps/spreed'))

	return window
}

module.exports = {
	createTalkWindow,
}
