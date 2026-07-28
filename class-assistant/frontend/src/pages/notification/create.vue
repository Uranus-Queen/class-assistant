<script setup lang="ts">
definePage({
  name: 'notification-create',
  style: { navigationBarTitleText: '发布通知' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const classId = computed(() => route.query.classId as string)

const form = reactive({
  title: '',
  content: '',
})

const loading = ref(false)

async function handleSubmit() {
  if (!form.title) { toast.warning('请输入通知标题'); return }
  if (!form.content) { toast.warning('请输入通知内容'); return }
  loading.value = true
  try {
    await classApi.createNotification(classId.value, {
      title: form.title,
      content: form.content,
    }).send()
    toast.success('发布成功')
    setTimeout(() => router.back(), 1000)
  }
  catch { /* handled */ }
  finally { loading.value = false }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="发布通知" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <wd-cell-group border custom-class="mb-4">
        <wd-input v-model="form.title" label="通知标题" placeholder="请输入通知标题" clearable required />
        <wd-input v-model="form.content" label="通知内容" placeholder="请输入通知内容" clearable required type="textarea" rows="5" />
      </wd-cell-group>

      <wd-button type="primary" block :loading="loading" @click="handleSubmit">
        发布通知
      </wd-button>
    </view>
  </view>
</template>
