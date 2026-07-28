<script setup lang="ts">
definePage({
  name: 'class-list',
  layout: 'tabbar',
  style: { navigationBarTitleText: '我的班级' },
})

const router = useRouter()
const userStore = useUserStore()

const { data, loading, send } = useRequest(
  () => classApi.getUserClasses(),
  { immediate: false },
)

const classes = computed(() => {
  const result = data.value as any
  return result?.data ?? result ?? []
})

onMounted(() => {
  if (userStore.isLoggedIn) send()
})

function toDetail(id: string) {
  router.push({ name: 'class-detail', query: { id } })
}
</script>

<template>
  <view class="page-container min-h-screen py-3 px-3">
    <view v-if="loading" class="flex flex-col items-center py-10">
      <wd-loading />
      <text class="mt-2 text-3 text-white/70">加载中...</text>
    </view>

    <view v-else-if="classes.length === 0" class="py-20 text-center text-white/70">
      <view class="mb-3 text-5">
        暂无班级
      </view>
      <view class="text-3">
        去首页创建或加入班级吧
      </view>
    </view>

    <view v-else class="grid grid-cols-1 gap-3">
      <view
        v-for="cls in classes" :key="cls.id"
        class="glass-card p-4"
        @click="toDetail(cls.id)"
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
</template>
