<!--
  - SPDX-FileCopyrightText: 2024 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
  -->

<script setup lang="ts">
import { onMounted, provide, ref } from 'vue'
import AppWindow from '../../shared/components/AppWindow.vue'
import TalkWrapper from './TalkWrapper/TalkWrapper.vue'
import TitleBar from './TitleBar/TitleBar.vue'
import { appData } from '../../app/AppData.js'
import { refetchAppDataWithRetry } from '../../app/appData.service.js'
import { createViewer } from './Viewer/Viewer.js'

const isTalkInitialized = ref(false)
provide('talk:isInitialized', isTalkInitialized)

window.OCA.Viewer = createViewer()

const refreshKey = 'talk-desktop:capabilities-refreshed'
const isAppDataReady = ref(false)

onMounted(async () => {
	// Reuse the fresh snapshot on the automatic reload, even if capabilities vary per request.
	if (sessionStorage.getItem(refreshKey)) {
		sessionStorage.removeItem(refreshKey)
		isAppDataReady.value = true
		return
	}

	const previous = appData.serverData
	await refetchAppDataWithRetry(appData)
	if (!appData.credentials) {
		return
	}

	const changed = await window.TALK_DESKTOP.updateAppData(appData.serverData, previous)
	appData.persistServerData()
	if (changed) {
		sessionStorage.setItem(refreshKey, 'true')
		window.location.reload()
	} else {
		isAppDataReady.value = true
	}
})
</script>

<template>
	<AppWindow>
		<div id="skip-actions" />
		<TitleBar id="header" />
		<TalkWrapper v-if="isAppDataReady" @ready="isTalkInitialized = true" />
	</AppWindow>
</template>
