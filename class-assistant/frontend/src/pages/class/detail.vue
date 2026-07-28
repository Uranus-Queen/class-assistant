<script setup lang="ts">
definePage({
  name: 'class-detail',
  style: { navigationBarTitleText: '班级详情' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const classId = computed(() => route.query.id as string)
const activeTab = ref(0)

const { data: classData, send: loadClass } = useRequest(
  () => classApi.getClassDetail(classId.value),
  { immediate: false },
)

const { data: hwData, send: loadHomeworks } = useRequest(
  () => classApi.getHomeworkList(classId.value),
  { immediate: false },
)

const { data: folderData, send: loadFolders } = useRequest(
  () => classApi.getFolders(classId.value),
  { immediate: false },
)

const { data: voteData, send: loadVotes } = useRequest(
  () => classApi.getVotes(classId.value),
  { immediate: false },
)

const { data: notifData, send: loadNotifs } = useRequest(
  () => classApi.getNotifications(classId.value),
  { immediate: false },
)

const cls = computed(() => (classData.value as any)?.data ?? classData.value)
const homeworks = computed(() => (hwData.value as any)?.data ?? hwData.value ?? [])
const folders = computed(() => (folderData.value as any)?.data ?? folderData.value ?? [])
const votes = computed(() => (voteData.value as any)?.data ?? voteData.value ?? [])
const notifications = computed(() => (notifData.value as any)?.data ?? notifData.value ?? [])

onMounted(() => {
  loadClass()
  loadHomeworks()
  loadFolders()
  loadVotes()
  loadNotifs()
})

function toHomeworkDetail(id: string) {
  router.push({ name: 'homework-detail', query: { id } })
}

function toResource() {
  router.push({ name: 'resource-index', query: { classId: classId.value } })
}

function toVoteDetail(id: string) {
  router.push({ name: 'vote-detail', query: { id } })
}

function toCreateHomework() {
  router.push({ name: 'homework-create', query: { classId: classId.value } })
}

function toCreateVote() {
  router.push({ name: 'vote-create', query: { classId: classId.value } })
}

function toCreateNotification() {
  router.push({ name: 'notification-create', query: { classId: classId.value } })
}

const isMonitor = computed(() => cls.value?.my_role === 'monitor')
</script>

<template>
  <view class="page-container min-h-screen">
    <wd-navbar title="班级详情" left-arrow @click-left="router.back()" />

    <view v-if="cls" class="glass-panel mx-3 mt-3 px-4 py-3">
      <view class="mb-1 text-5 font-bold wot-text-text-main">
        {{ cls.name }}
      </view>
      <view class="mb-1 text-3 wot-text-text-secondary">
        {{ cls.school }} &middot; {{ cls.department }} &middot; {{ cls.grade }}
      </view>
      <view class="flex items-center gap-2 text-2.5 wot-text-text-auxiliary">
        <text>邀请码: {{ cls.invite_code }}</text>
      </view>
    </view>

    <wd-tabs v-model="activeTab" sticky>
      <wd-tab title="作业">
        <view class="p-3">
          <view v-if="homeworks.length === 0" class="py-10 text-center text-3 text-white/70">
            暂无作业
          </view>
          <view v-for="hw in homeworks" :key="hw.id" class="glass-card mb-3 p-3" @click="toHomeworkDetail(hw.id)">
            <view class="mb-1 text-4 font-bold wot-text-text-main">{{ hw.title }}</view>
            <view class="text-2.5 wot-text-text-secondary">
              截止: {{ hw.deadline }}
            </view>
          </view>
          <view v-if="isMonitor" class="fixed bottom-20 right-5 z-999">
            <view class="glass-fab flex h-14 w-14 items-center justify-center" @click="toCreateHomework">
              <wd-icon name="add" size="28px" color="#fff" />
            </view>
          </view>
        </view>
      </wd-tab>

      <wd-tab title="资料库">
        <view class="p-3">
          <view v-if="folders.length === 0" class="py-10 text-center text-3 text-white/70">
            暂无资料
          </view>
          <view v-for="folder in folders" :key="folder.id" class="glass-card mb-3 p-3" @click="toResource()">
            <view class="flex items-center gap-2">
              <wd-icon name="folder" size="20px" />
              <text class="text-4 wot-text-text-main">{{ folder.name }}</text>
            </view>
          </view>
          <view class="mt-4 text-center">
            <wd-button size="small" @click="toResource()">进入资料库</wd-button>
          </view>
        </view>
      </wd-tab>

      <wd-tab title="投票">
        <view class="p-3">
          <view v-if="votes.length === 0" class="py-10 text-center text-3 text-white/70">
            暂无投票
          </view>
          <view v-for="vote in votes" :key="vote.id" class="glass-card mb-3 p-3" @click="toVoteDetail(vote.id)">
            <view class="mb-1 text-4 font-bold wot-text-text-main">{{ vote.title }}</view>
            <view class="text-2.5 wot-text-text-secondary">
              截止: {{ vote.deadline }}
            </view>
          </view>
          <view v-if="isMonitor" class="fixed bottom-20 right-5 z-999">
            <view class="glass-fab flex h-14 w-14 items-center justify-center" @click="toCreateVote">
              <wd-icon name="add" size="28px" color="#fff" />
            </view>
          </view>
        </view>
      </wd-tab>

      <wd-tab title="通知">
        <view class="p-3">
          <view v-if="notifications.length === 0" class="py-10 text-center text-3 text-white/70">
            暂无通知
          </view>
          <view v-for="n in notifications" :key="n.id" class="glass-card mb-3 p-3" :class="{ 'border-l-4 border-white/40': !n.is_read }">
            <view class="mb-1 flex items-center gap-2">
              <view v-if="!n.is_read" class="h-2 w-2 rounded-full bg-white" />
              <text class="text-4 font-bold wot-text-text-main">{{ n.title }}</text>
            </view>
            <view class="text-2.5 wot-text-text-secondary">{{ n.content }}</view>
            <view class="mt-1 text-2 wot-text-text-auxiliary">{{ n.created_at }}</view>
          </view>
          <view v-if="isMonitor" class="fixed bottom-20 right-5 z-999">
            <view class="glass-fab flex h-14 w-14 items-center justify-center" @click="toCreateNotification">
              <wd-icon name="add" size="28px" color="#fff" />
            </view>
          </view>
        </view>
      </wd-tab>
    </wd-tabs>
  </view>
</template>
