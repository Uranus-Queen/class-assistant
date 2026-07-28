<script setup lang="ts">
definePage({
  name: 'vote-detail',
  style: { navigationBarTitleText: '投票详情' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const voteId = computed(() => route.query.id as string)

const { data, loading, send } = useRequest(
  () => classApi.getVoteDetail(voteId.value),
  { immediate: true },
)

const vote = computed(() => (data.value as any)?.data?.vote ?? (data.value as any)?.vote)
const myRecord = computed(() => (data.value as any)?.data?.my_record ?? (data.value as any)?.my_record)
const hasVoted = computed(() => !!myRecord.value)

const selectedOptions = ref<number[]>([])

function toggleOption(index: number) {
  if (hasVoted.value) return
  if (vote.value?.type === 'single') {
    selectedOptions.value = [index]
  }
  else {
    const idx = selectedOptions.value.indexOf(index)
    if (idx >= 0) {
      selectedOptions.value.splice(idx, 1)
    }
    else {
      selectedOptions.value.push(index)
    }
  }
}

const submitting = ref(false)
async function handleVote() {
  if (selectedOptions.value.length === 0) {
    toast.warning('请选择选项')
    return
  }
  submitting.value = true
  try {
    await classApi.castVote(voteId.value, selectedOptions.value).send()
    toast.success('投票成功')
    send()
  }
  catch { /* handled */ }
  finally { submitting.value = false }
}

function viewResults() {
  router.push({ name: 'vote-result', query: { id: voteId.value } })
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="投票详情" left-arrow @click-left="router.back()">
      <template #right>
        <wd-button size="small" @click="viewResults">查看结果</wd-button>
      </template>
    </wd-navbar>

    <view class="p-4">
      <view v-if="loading" class="flex flex-col items-center py-10">
        <wd-loading />
        <text class="mt-2 text-3 text-white/70">加载中...</text>
      </view>

      <view v-else-if="vote" class="glass-card mb-4 p-4">
        <view class="mb-2 text-5 font-bold wot-text-text-main">{{ vote.title }}</view>
        <view v-if="vote.description" class="mb-2 text-3 wot-text-text-secondary">{{ vote.description }}</view>
        <view class="mb-1 flex gap-4 text-2.5 wot-text-text-auxiliary">
          <text>{{ vote.type === 'single' ? '单选' : '多选' }}</text>
          <text>{{ vote.anonymous ? '匿名' : '公开' }}</text>
        </view>
        <view class="text-2 wot-text-text-auxiliary">截止: {{ vote.deadline }}</view>
      </view>

      <view v-if="hasVoted" class="glass-card mb-4 p-4 text-center">
        <view class="text-5 font-bold text-green-300">已投票</view>
        <view class="mt-2 text-2.5 text-white/70">
          你选择的: {{ myRecord.option_indexes?.map((i: number) => vote?.options?.[i]?.text).join(', ') }}
        </view>
      </view>

      <view v-else class="mb-4">
        <view
          v-for="(opt, idx) in (vote?.options || [])"
          :key="idx"
          class="glass-card mb-2 p-3"
          :class="{ 'border-2 border-white/60': selectedOptions.includes(idx) }"
          @click="toggleOption(idx)"
        >
          <view class="flex items-center gap-3">
            <wd-icon
              :name="vote?.type === 'single' ? (selectedOptions.includes(idx) ? 'radio-on' : 'radio-off') : (selectedOptions.includes(idx) ? 'check-on' : 'check-off')"
              size="20px"
              :color="selectedOptions.includes(idx) ? '#fff' : 'rgba(255,255,255,0.4)'"
            />
            <text class="text-4 wot-text-text-main">{{ opt.text }}</text>
          </view>
        </view>

        <wd-button type="primary" block :loading="submitting" @click="handleVote" class="mt-4">
          提交投票
        </wd-button>
      </view>
    </view>
  </view>
</template>
