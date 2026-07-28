<script setup lang="ts">
definePage({
  name: 'vote-result',
  style: { navigationBarTitleText: '投票结果' },
})

const router = useRouter()
const route = useRoute()
const voteId = computed(() => route.query.id as string)

const { data, loading, send } = useRequest(
  () => classApi.getVoteResults(voteId.value),
  { immediate: true },
)

const results = computed(() => {
  const d = (data.value as any)
  return d?.data ?? d ?? []
})

function getPercentage(index: number) {
  const res = results.value as any[]
  if (!res || res.length === 0) return 0
  const total = res.reduce((sum: number, r: any) => sum + (r.count || 0), 0)
  if (total === 0) return 0
  return Math.round((res[index]?.count || 0) / total * 100)
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="投票结果" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <view v-if="loading" class="flex flex-col items-center py-10">
        <wd-loading />
        <text class="mt-2 text-3 text-white/70">加载中...</text>
      </view>

      <view v-else-if="results.length === 0" class="py-10 text-center text-3 text-white/70">
        暂无投票结果
      </view>

      <view v-for="(item, idx) in results" :key="idx" class="glass-card mb-3 p-4">
        <view class="mb-2 flex items-center justify-between">
          <text class="text-4 font-bold wot-text-text-main">{{ (item as any).option_text }}</text>
          <text class="text-3 wot-text-text-secondary">{{ (item as any).count }}票</text>
        </view>
        <wd-progress :percentage="getPercentage(idx)" />
        <text class="mt-1 text-2 wot-text-text-auxiliary">{{ getPercentage(idx) }}%</text>
      </view>
    </view>
  </view>
</template>
