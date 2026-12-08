<template>
  <a :href="url" aria-label="查看最新反馈群二维码" @click.prevent="openLink(url)">
    <img v-if="source < urls.length" :src="url" alt="反馈群二维码" @error="source++" />
    <span v-else>查看最新反馈群二维码</span>
  </a>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { WECHAT_GROUP_QR_URL, WECHAT_GROUP_QR_MIRROR_URL } from '@/config/opensource'
import { openLink } from '@/utils/external-link'

const urls = [WECHAT_GROUP_QR_URL, WECHAT_GROUP_QR_MIRROR_URL]
const source = ref(0)
const url = computed(() => urls[source.value] ?? WECHAT_GROUP_QR_URL)
</script>
