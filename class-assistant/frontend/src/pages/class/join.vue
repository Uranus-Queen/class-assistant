<script setup lang="ts">
definePage({
  name: 'class-join',
  style: { navigationBarTitleText: '加入班级' },
})

const router = useRouter()
const toast = useGlobalToast()

const code = ref('')
const loading = ref(false)

async function handleJoin() {
  const trimmed = code.value.trim().toUpperCase()
  if (trimmed.length !== 6) {
    toast.warning('请输入6位邀请码')
    return
  }
  loading.value = true
  try {
    const res = await classApi.joinClass(trimmed).send()
    toast.success('加入成功')
    setTimeout(() => router.back(), 1000)
  }
  catch { /* handled by alova */ }
  finally { loading.value = false }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="加入班级" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <view class="mb-6 text-center">
        <view class="mb-2 text-5 font-bold text-white drop-shadow-md">
          输入邀请码
        </view>
        <view class="text-3 text-white/70">
          向班委获取6位班级邀请码
        </view>
      </view>

      <view class="glass-panel p-4">
        <wd-input
          v-model="code"
          placeholder="请输入6位邀请码"
          maxlength="6"
          clearable
          custom-style="text-align: center; font-size: 24px; letter-spacing: 8px;"
        />
      </view>

      <view class="mt-6">
        <wd-button type="primary" block :loading="loading" @click="handleJoin">
          加入班级
        </wd-button>
      </view>
    </view>
  </view>
</template>
