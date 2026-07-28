<script setup lang="ts">
definePage({
  name: 'mine',
  layout: 'tabbar',
  style: { navigationBarTitleText: '我的' },
})

const router = useRouter()
const userStore = useUserStore()
const toast = useGlobalToast()

userStore.restoreToken()

const { data, send } = useRequest(
  () => classApi.getUserInfo(),
  { immediate: false },
)

const userInfo = computed(() => {
  const d = (data.value as any)
  return d?.data?.user ?? d?.user ?? userStore.userInfo
})

const classCount = computed(() => {
  const d = (data.value as any)
  return d?.data?.classes?.length ?? d?.classes?.length ?? userStore.classes.length
})

onMounted(() => {
  if (userStore.isLoggedIn) send()
})

function handleLogout() {
  userStore.logout()
  toast.success('已退出登录')
  router.pushTab({ name: 'index' })
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <view v-if="!userStore.isLoggedIn" class="flex flex-col items-center justify-center pt-20">
      <view class="mb-4 text-5 text-white/70">
        请先登录
      </view>
      <wd-button type="primary" @click="router.pushTab({ name: 'index' })">
        去登录
      </wd-button>
    </view>

    <view v-else>
      <view class="glass-card mx-3 mt-3 px-4 py-8 text-center">
        <image
          :src="userInfo?.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'"
          class="mx-auto mb-3 h-20 w-20 rounded-full border-2 border-white/40"
        />
        <view class="text-5 font-bold wot-text-text-main">
          {{ userInfo?.nickname || '未知用户' }}
        </view>
      </view>

      <view class="mx-3 mt-4">
        <wd-cell-group border custom-class="rounded-lg overflow-hidden">
          <wd-cell title="加入班级" :value="`${classCount || 0} 个`" />
        </wd-cell-group>

        <view class="mt-6">
          <wd-button type="default" block @click="handleLogout" custom-style="background: rgba(255,100,100,0.3) !important; border-color: rgba(255,150,150,0.4) !important; color: #ffcccc !important;">
            退出登录
          </wd-button>
        </view>
      </view>
    </view>
  </view>
</template>
