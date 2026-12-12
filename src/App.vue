<script setup lang="ts">
import { onMounted } from 'vue';
import { useAppStore } from '@/stores/useAppStore';

const appStore = useAppStore();

onMounted(() => {
  void appStore.initStorage();
});
</script>

<template>
  <router-view />
</template>
