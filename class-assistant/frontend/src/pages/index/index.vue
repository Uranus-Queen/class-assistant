<script setup lang="ts">
definePage({
  name: 'index',
  layout: 'tabbar',
  style: { navigationBarTitleText: '班级助手' },
})

const router = useRouter()
const userStore = useUserStore()
const toast = useGlobalToast()

const showCreatePopup = ref(false)

userStore.restoreToken()

const { data: infoData, loading: infoLoading, send: loadInfo } = useRequest(
  () => classApi.getUserInfo(),
  { immediate: false },
)

const { data: classesData, loading: classesLoading, send: loadClasses } = useRequest(
  () => classApi.getUserClasses(),
  { immediate: false },
)

const classes = computed(() => {
  const result = classesData.value as any
  return result?.data ?? result ?? []
})

const userInfo = computed(() => userStore.userInfo)

watch(() => userStore.token, (val) => {
  if (val) {
    loadInfo()
    loadClasses()
  }
})

onMounted(() => {
  if (userStore.isLoggedIn) {
    loadInfo()
    loadClasses()
  }
})

async function handleMockLogin() {
  const openid = `user_${Date.now()}`
  const nickname = `同学${Math.floor(Math.random() * 1000)}`
  const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${nickname}`
  await userStore.login(openid, nickname, avatar)
  loadInfo()
  loadClasses()
}

function toClassDetail(id: string) {
  router.push({ name: 'class-detail', query: { id } })
}

function toCreateClass() {
  showCreatePopup.value = false
  router.push({ name: 'class-create' })
}

function toJoinClass() {
  showCreatePopup.value = false
  router.push({ name: 'class-join' })
}
</script>

<template>
  <view class="page-container min-h-screen py-3 px-3">
      <view v-if="!userStore.isLoggedIn" class="flex flex-col items-center justify-center pt-20">
        <view class="mb-4 text-8 font-bold text-white drop-shadow-lg">
          班级助手
        </view>
        <view class="mb-8 text-4 text-white/80">
          让班级事务更简单
        </view>
        <wd-button type="primary" size="large" block @click="handleMockLogin">
          模拟登录
        </wd-button>
    </view>

    <view v-else>
        <view class="mb-4 flex items-center gap-3">
          <view class="text-5 font-bold text-white drop-shadow-md">
            我的班级
          </view>
      </view>

        <view v-if="classesLoading" class="flex flex-col items-center py-10">
          <wd-loading />
          <text class="mt-2 text-3 text-white/70">加载中...</text>
        </view>

        <view v-else-if="classes.length === 0" class="py-10 text-center text-white/70">
          <view class="mb-3 text-5">
            暂无班级
          </view>
          <view class="text-3">
            点击右下角按钮创建或加入班级
          </view>
        </view>

        <view v-else class="grid grid-cols-1 gap-3">
          <view
            v-for="cls in classes" :key="cls.id"
            class="glass-card p-4"
            @click="toClassDetail(cls.id)"
          >
            <view class="mb-2 text-4 font-bold wot-text-text-main">
              {{ cls.name }}
            </view>
            <view class="mb-1 text-3 wot-text-text-secondary">
              {{ cls.school }} {{ cls.department }}
            </view>
            <view class="text-2.5 wot-text-text-auxiliary">
              {{ cls.grade }} | {{ cls.member_count || 0 }}人
            </view>
          </view>
        </view>
    </view>

      <view
        v-if="userStore.isLoggedIn"
        class="fixed bottom-25 right-5 z-999"
        @click="showCreatePopup = true"
      >
        <view class="glass-fab flex h-14 w-14 items-center justify-center">
          <wd-icon name="add" size="28px" color="#fff" />
        </view>
      </view>

      <wd-popup v-model="showCreatePopup" position="bottom" custom-style="border-radius: 24px 24px 0 0; background: rgba(255,255,255,0.85); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);">
        <view class="p-5">
          <view class="mb-4 text-center text-4 font-bold wot-text-text-main">
            选择操作
          </view>
          <wd-cell-group border custom-class="rounded-lg overflow-hidden mb-3">
            <wd-cell title="创建班级" is-link @click="toCreateClass" />
            <wd-cell title="加入班级" is-link @click="toJoinClass" />
          </wd-cell-group>
          <wd-button block @click="showCreatePopup = false">
            取消
          </wd-button>
        </view>
      </wd-popup>
  </view>
</template>
