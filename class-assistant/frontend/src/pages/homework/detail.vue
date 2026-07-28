<script setup lang="ts">
definePage({
  name: 'homework-detail',
  style: { navigationBarTitleText: '作业详情' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const homeworkId = computed(() => route.query.id as string)

const { data: subData, loading: subLoading, send: loadSub } = useRequest(
  () => classApi.getMySubmission(homeworkId.value),
  { immediate: false },
)

const mySubmission = computed(() => (subData.value as any)?.data ?? subData.value)

const { data: allSubData, send: loadAllSubs } = useRequest(
  () => classApi.getSubmissions(homeworkId.value),
  { immediate: false },
)

const allSubs = computed(() => (allSubData.value as any)?.data ?? allSubData.value ?? [])

onMounted(() => {
  loadSub()
  loadAllSubs()
})

async function handleSubmitHomework() {
  try {
    const res: any = await new Promise((resolve, reject) => {
      uni.chooseMessageFile({
        count: 1,
        type: 'file',
        success: resolve,
        fail: reject,
      })
    })
    const file = res.tempFiles[0]
    await classApi.submitHomework(homeworkId.value, file.path)
    toast.success('提交成功')
    loadSub()
    loadAllSubs()
  }
  catch { /* handled */ }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="作业详情" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <view v-if="subLoading" class="flex flex-col items-center py-10">
        <wd-loading />
        <text class="mt-2 text-3 text-white/70">加载中...</text>
      </view>

      <view v-else>
        <view v-if="mySubmission" class="glass-card mb-4 p-4 text-center">
          <view class="text-4 font-bold text-green-300">
            已提交
          </view>
          <view class="mt-1 text-2.5 text-white/70">
            {{ mySubmission.filename }}
          </view>
          <view class="mt-1 text-2 text-white/40">
            提交时间: {{ mySubmission.created_at }}
          </view>
        </view>

        <view v-else class="mb-4">
          <wd-button type="primary" block @click="handleSubmitHomework">
            提交作业
          </wd-button>
        </view>

        <view class="mb-3 text-4 font-bold text-white drop-shadow-sm">
          提交列表
        </view>

        <view v-for="sub in allSubs" :key="sub.id" class="glass-card mb-2 p-3">
          <view class="flex items-center justify-between">
            <view>
              <text class="text-3 font-bold wot-text-text-main">{{ sub.student_name }}</text>
              <text class="ml-2 text-2.5 wot-text-text-secondary">{{ sub.filename }}</text>
            </view>
            <view class="text-2.5" :class="sub.status === 'submitted' ? 'text-green-300' : 'text-red-300'">
              {{ sub.status === 'submitted' ? '已提交' : '未提交' }}
            </view>
          </view>
          <view class="mt-1 text-2 wot-text-text-auxiliary">{{ sub.created_at }}</view>
        </view>

        <view v-if="allSubs.length === 0" class="py-10 text-center text-3 text-white/70">
          暂无提交
        </view>
      </view>
    </view>
  </view>
</template>
