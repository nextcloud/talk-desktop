/*!
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { AppData } from '../AppData.js'
import { updateAppData } from '../updateAppData.js'

describe('updateAppData', () => {
	const userMetadata = { id: 'alice' }
	const conversations = { 'sort-order': 'activity', 'group-mode': 'none' }
	const capabilities = { spreed: { config: { conversations } } }
	const data = { userMetadata, capabilities, version: { talk: '25' } }

	let session
	beforeEach(() => {
		session = new AppData().fromJSON({ ...data, serverUrl: 'https://cloud.test', credentials: { user: 'alice' } })
	})

	for (const [key, value] of [['sort-order', 'alphabetical'], ['group-mode', 'group-first'], ['group-mode', 'private-first']]) {
		it(`reloads after changing ${key} to ${value} and restores it on the next load`, () => {
			const updated = structuredClone(data)
			updated.capabilities.spreed.config.conversations[key] = value

			assert.equal(updateAppData(session, updated, session.serverData), true)
			const nextPage = new AppData().fromJSON(structuredClone(session.toJSON()))
			assert.deepEqual(nextPage.capabilities, updated.capabilities)
			assert.equal(updateAppData(session, updated, nextPage.serverData), false)
		})
	}

	it('ignores reordered capability keys', () => {
		const updated = structuredClone(data)
		updated.capabilities.spreed.config.conversations = { 'group-mode': 'none', 'sort-order': 'activity' }
		assert.equal(updateAppData(session, updated, session.serverData), false)
	})

	for (const [key, value, reload] of [
		['language', 'de', true],
		['locale', 'de_DE', true],
		['displayname', 'Alice', true],
		['display-name', 'Alice', true],
		['groups', ['admin'], true],
		['quota', { free: 123 }, false],
		['lastLogin', 123456, false],
	]) {
		it(`updates ${key} ${reload ? 'with' : 'without'} a reload`, () => {
			const updated = structuredClone(data)
			updated.userMetadata[key] = value
			assert.equal(updateAppData(session, updated, session.serverData), reload)
			assert.deepEqual(session.userMetadata, updated.userMetadata)
		})
	}

	it('restores the latest preferences on a cold launch without another reload', (t) => {
		const login = session.toJSON()
		const updated = structuredClone(data)
		updated.capabilities.spreed.config.conversations['sort-order'] = 'alphabetical'
		assert.equal(updateAppData(session, updated, session.serverData), true)

		const storage = new Map()
		t.mock.getter(globalThis, 'localStorage', () => ({
			getItem: (key) => storage.get(key),
			setItem: (key, value) => storage.set(key, value),
		}))
		session.persistServerData()
		assert.deepEqual(JSON.parse(storage.get(session.serverDataKey)), updated)

		const nextSession = new AppData().fromJSON(login)
		const page = new AppData().fromJSON(login)
		page.restoreServerData()
		assert.equal(updateAppData(nextSession, updated, page.serverData), false)
		assert.deepEqual(nextSession.serverData, updated)
	})
})
