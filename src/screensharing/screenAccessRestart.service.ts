/*!
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { BrowserWindow } from 'electron'

import { app } from 'electron'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Calls saved longer ago than this are not restored, the app was not reopened by the system */
const RESTORE_TIMEOUT = 2 * 60 * 1000

let isScreenAccessRequested = false
let isAppQuitting = false

app.on('before-quit', () => {
	isAppQuitting = true
})

/**
 * Get the path to the file with the call to restore
 */
function getCallFilePath() {
	return join(app.getPath('userData'), 'call-to-restore.json')
}

/**
 * Remember that the screen access was requested, so the system may ask to restart the app
 */
export function markScreenAccessRequested() {
	isScreenAccessRequested = true
}

/**
 * Allow "Quit & Reopen" from the macOS screen recording settings during a call and save the call to restore.
 * Talk prevents page unload during a call, which silently cancels quitting in Electron.
 * The system sends a regular quit request, there is no way to distinguish it from a quit by the user.
 *
 * @param window - Talk browser window
 */
export function applyScreenAccessRestart(window: BrowserWindow) {
	window.webContents.on('will-prevent-unload', (event) => {
		if (!isScreenAccessRequested || !isAppQuitting) {
			return
		}

		// In Electron, preventing this event ignores the page's request to stay
		event.preventDefault()

		const callPath = new URL(window.webContents.getURL()).hash.match(/^#(\/call\/[^/?#]+)/)?.[1]
		if (!callPath) {
			return
		}

		try {
			// Must be synchronous, the app is quitting
			writeFileSync(getCallFilePath(), JSON.stringify({ callPath, savedAt: Date.now() }))
		} catch (error) {
			console.error('Failed to save the call to restore', error)
		}
	})
}

/**
 * Get the route of the call to restore after the restart, if any. The call is only restored once.
 */
export function takeCallRouteToRestore(): string | null {
	try {
		const { callPath, savedAt } = JSON.parse(readFileSync(getCallFilePath(), 'utf-8')) as { callPath: string, savedAt: number }
		rmSync(getCallFilePath())
		return Date.now() - savedAt < RESTORE_TIMEOUT ? `${callPath}#direct-call` : null
	} catch {
		// Nothing to restore
		return null
	}
}
