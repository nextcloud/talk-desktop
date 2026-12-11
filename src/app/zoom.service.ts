/*!
 * SPDX-FileCopyrightText: 2023 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { BrowserWindow } from 'electron'
import { ZOOM_MAX, ZOOM_MIN } from '../constants.js'
import { getAppConfig, onAppConfigChange, setAppConfig } from './AppConfig.ts'
import { isMac } from './system.utils.ts'
import { getScaledTitleBar } from './utils.ts'

/**
 * Electron zoom level factor. scale factor is 1.2 ** level
 */
const ELECTRON_ZOOM_LEVEL_FACTOR = 1.2

/**
 * Default Electron zoom level change on hotkey - half a level
 */
const ZOOM_STEP_FACTOR = Math.pow(ELECTRON_ZOOM_LEVEL_FACTOR, 0.5)

/**
 * Set zoom factor config with range check
 *
 * @param zoomFactor - Zoom factor
 */
function setZoomContig(zoomFactor: number) {
	// Limit zoom level to custom title bar limits
	if (zoomFactor < ZOOM_MIN || zoomFactor > ZOOM_MAX) {
		return
	}

	setAppConfig('zoomFactor', zoomFactor)
}

/**
 * Increase zoom level
 */
export function increaseZoom() {
	setZoomContig(getAppConfig('zoomFactor') * ZOOM_STEP_FACTOR)
}

/**
 * Decrease zoom level
 */
export function decreaseZoom() {
	setZoomContig(getAppConfig('zoomFactor') / ZOOM_STEP_FACTOR)
}

/**
 * Reset zoom level
 */
export function resetZoom() {
	setAppConfig('zoomFactor', undefined)
}

/**
 * Enable zooming a window by mouse wheel
 *
 * @param browserWindow - Browser window
 */
export function applyWheelZoom(browserWindow: BrowserWindow) {
	browserWindow.webContents.on('zoom-changed', (event, zoomDirection) => {
		if (zoomDirection === 'in') {
			increaseZoom()
		} else {
			decreaseZoom()
		}
	})
}

/**
 * Apply zoom to all windows
 *
 * @param zoomFactor - Zoom factor
 */
function applyZoom(zoomFactor: number) {
	for (const browserWindow of BrowserWindow.getAllWindows()) {
		browserWindow.webContents.setZoomFactor(zoomFactor)

		if (isMac) {
			const hasCustomButtonPosition = !!browserWindow.getWindowButtonPosition()
			if (hasCustomButtonPosition) {
				browserWindow.setWindowButtonPosition(getScaledTitleBar().trafficLightPosition)
			}
		} else {
			try {
				browserWindow.setTitleBarOverlay({
					height: getScaledTitleBar().titleBarOverlay.height,
				})
			} catch (error) {
				if (error instanceof TypeError && error.message === 'Titlebar overlay is not enabled') {
					// There is no method to check whether a window has custom title bar with overlay
					// Exception is expected when there is no one
				} else {
					throw error
				}
			}
		}
	}
}

onAppConfigChange('zoomFactor', applyZoom)
