<!--
  - SPDX-FileCopyrightText: 2025 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
  -->

<script setup lang="ts">
import { onMounted } from 'vue'
import { subscribeBroadcast } from '../../../shared/broadcast.service.ts'
import { useNotificationsStore } from '../notifications/notifications.store.js'
import { registerTalkDesktopSettingsSection } from '../Settings/index.ts'
import { openConversation } from './talk.service.ts'
import { useBadgeCountIntegration } from './useBadgeCountIntegration.ts'

import '@nextcloud/talk/src/integrations/reference/reference.ts'

const emit = defineEmits<{
	ready: []
}>()

useNotificationsStore()

onMounted(async () => {
	// Importing the main Talk entry point mounts a Vue app to the #content
	await import('@nextcloud/talk/src/main.js')

	// Additional integrations
	registerTalkDesktopSettingsSection()
	subscribeBroadcast('talk:conversation:open', ({ token, directCall }) => openConversation(token, { directCall }))
	useBadgeCountIntegration()

	// Ready
	emit('ready')
})
</script>

<template>
	<div id="content" />
</template>
