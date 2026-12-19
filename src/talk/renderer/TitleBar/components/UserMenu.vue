<!--
  - SPDX-FileCopyrightText: 2023 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
  -->

<script setup lang="ts">
import type { UserStatusStatusType } from '../../UserStatus/userStatus.types.ts'

import { t } from '@nextcloud/l10n'
import { generateUrl } from '@nextcloud/router'
import { storeToRefs } from 'pinia'
import { ref } from 'vue'
import NcActionButton from '@nextcloud/vue/components/NcActionButton'
import NcActionLink from '@nextcloud/vue/components/NcActionLink'
import NcActions from '@nextcloud/vue/components/NcActions'
import NcActionSeparator from '@nextcloud/vue/components/NcActionSeparator'
import NcAvatar from '@nextcloud/vue/components/NcAvatar'
import NcUserStatusIcon from '@nextcloud/vue/components/NcUserStatusIcon'
import IconChevronLeft from 'vue-material-design-icons/ChevronLeft.vue'
import IconEmoticonOutline from 'vue-material-design-icons/EmoticonOutline.vue'
import IconLogout from 'vue-material-design-icons/Logout.vue'
import IconPower from 'vue-material-design-icons/Power.vue'
import AccountFavicon from '../../../../shared/components/AccountFavicon.vue'
import UserStatusDialog from '../../UserStatus/UserStatusDialog.vue'
import { appData } from '../../../../app/AppData.js'
import { useUserStatusStore } from '../../UserStatus/userStatus.store.ts'
import { availableUserStatusStatusTypes, userStatusTranslations } from '../../UserStatus/userStatus.utils.ts'

// TODO: define a proper type for userMetadata
const user = appData.userMetadata! as { id: string, 'display-name': string }

const userStatusStore = useUserStatusStore()
const { userStatus } = storeToRefs(userStatusStore)
const serverUrl = appData.serverUrl! as string
const serverUrlShort = serverUrl.replace(/^https?:\/\//, '')
const theming = appData.capabilities.theming

const isUserStatusDialogOpen = ref(false)
const userStatusSubMenuOpen = ref(false)

const userProfileLink = generateUrl('/u/{userid}', { userid: user.id })

const logout = window.TALK_DESKTOP.logout
const quit = window.TALK_DESKTOP.quit

const avatarSize = 32

/**
 * Handle user status type change
 *
 * @param status - new user status
 */
function handleUserStatusChange(status: UserStatusStatusType) {
	userStatusStore.saveUserStatus({ ...userStatus.value!, status })
	userStatusSubMenuOpen.value = false
}
</script>

<template>
	<NcActions
		aria-label="Settings menu"
		variant="tertiary-no-background"
		container="body"
		@open="userStatusSubMenuOpen = false">
		<template #icon>
			<NcAvatar
				class="user-menu__avatar"
				:user="user.id"
				:preloadedUserStatus="userStatus ?? undefined"
				:displayName="user['display-name']"
				:size="avatarSize"
				disableMenu
				disableTooltip />
		</template>

		<template v-if="userStatusSubMenuOpen">
			<NcActionButton @click="userStatusSubMenuOpen = false">
				<template #icon>
					<IconChevronLeft :size="20" />
				</template>
				{{ t('talk_desktop', 'Back') }}
			</NcActionButton>
			<NcActionButton
				v-for="status in availableUserStatusStatusTypes"
				:key="status"
				type="radio"
				:modelValue="userStatus?.status === status"
				@click="handleUserStatusChange(status)">
				<template #icon>
					<NcUserStatusIcon :status="status" />
				</template>
				{{ userStatusTranslations[status] }}
			</NcActionButton>
		</template>

		<template v-else>
			<NcActionLink
				:href="userProfileLink"
				target="_blank"
				:name="user['display-name']"
				closeAfterClick>
				{{ t('talk_desktop', 'View profile') }}
			</NcActionLink>

			<NcActionSeparator />

			<NcActionLink
				:href="serverUrl"
				target="_blank"
				:name="theming.name"
				closeAfterClick>
				<template #icon>
					<AccountFavicon :size="20" />
				</template>
				{{ serverUrlShort }}
			</NcActionLink>

			<NcActionSeparator />

			<template v-if="userStatus">
				<NcActionButton isMenu @click="userStatusSubMenuOpen = true">
					<template #icon>
						<NcUserStatusIcon :status="userStatus.status" />
					</template>
					{{ userStatusTranslations[userStatus.status] }}
				</NcActionButton>
				<NcActionButton key="custom-status" closeAfterClick @click="isUserStatusDialogOpen = true">
					<template #icon>
						<span v-if="userStatus.icon" style="font-size: 20px">
							{{ userStatus.icon }}
						</span>
						<IconEmoticonOutline v-else :size="20" />
					</template>
					{{ userStatus.message || t('talk_desktop', 'Set custom status') }}
				</NcActionButton>

				<NcActionSeparator />
			</template>

			<NcActionButton closeAfterClick @click="logout">
				<template #icon>
					<IconLogout :size="20" />
				</template>
				{{ t('talk_desktop', 'Log out') }}
			</NcActionButton>

			<NcActionSeparator />

			<NcActionButton closeAfterClick @click="quit">
				<template #icon>
					<IconPower :size="20" />
				</template>
				{{ t('talk_desktop', 'Quit') }}
			</NcActionButton>
		</template>
	</NcActions>

	<UserStatusDialog v-if="isUserStatusDialogOpen" @close="isUserStatusDialogOpen = false" />
</template>

<style scoped>
/* */
</style>
