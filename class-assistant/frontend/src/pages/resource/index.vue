<script setup lang="ts">
definePage({
  name: 'resource-index',
  style: { navigationBarTitleText: '资料库' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const classId = computed(() => route.query.classId as string)
const currentFolderId = ref('')
const currentFolderName = ref('')

const { data: folderData, send: loadFolders } = useRequest(
  () => classApi.getFolders(classId.value),
  { immediate: false },
)

const folders = computed(() => (folderData.value as any)?.data ?? folderData.value ?? [])

const { data: fileData, loading: fileLoading, send: loadFiles } = useRequest(
  () => classApi.getFiles(classId.value, currentFolderId.value),
  { immediate: false },
)

const files = computed(() => (fileData.value as any)?.data ?? fileData.value ?? [])

onMounted(() => { loadFolders() })

function enterFolder(folder: any) {
  currentFolderId.value = folder.id
  currentFolderName.value = folder.name
  loadFiles()
}

function goBack() {
  if (currentFolderId.value) {
    currentFolderId.value = ''
    currentFolderName.value = ''
  }
  else {
    router.back()
  }
}

async function handleUpload() {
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
    await classApi.uploadResource(classId.value, currentFolderId.value, file.path)
    toast.success('上传成功')
    loadFiles()
  }
  catch { /* handled */ }
}

function handleDownload(fileId: string) {
  const token = uni.getStorageSync('user')?.token || ''
  uni.downloadFile({
    url: `http://localhost:8080/api/resource/file/${fileId}/download`,
    header: token ? { Authorization: `Bearer ${token}` } : {},
    success: () => {
      toast.success('下载完成')
    },
  })
}

const showCreateFolderPopup = ref(false)
const newFolderName = ref('')

async function handleCreateFolder() {
  if (!newFolderName.value.trim()) {
    toast.warning('请输入文件夹名称')
    return
  }
  try {
    await classApi.createFolder(classId.value, {
      name: newFolderName.value.trim(),
      parent_id: currentFolderId.value || undefined,
    }).send()
    toast.success('创建成功')
    showCreateFolderPopup.value = false
    newFolderName.value = ''
    loadFolders()
  }
  catch { /* handled */ }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar :title="currentFolderName || '资料库'" left-arrow @click-left="goBack()">
      <template #right>
        <wd-icon name="add" size="22px" @click="showCreateFolderPopup = true" />
      </template>
    </wd-navbar>

    <view class="p-3">
      <view v-if="!currentFolderId">
        <view class="mb-3 text-4 font-bold text-white drop-shadow-sm">文件夹</view>
        <view v-if="folders.length === 0" class="py-10 text-center text-3 text-white/70">
          暂无文件夹
        </view>
        <view v-for="folder in folders" :key="folder.id" class="glass-card mb-2 flex items-center p-3" @click="enterFolder(folder)">
          <wd-icon name="folder" size="22px" class="mr-3" />
          <text class="flex-1 text-4 wot-text-text-main">{{ folder.name }}</text>
          <wd-icon name="arrow-right" size="16px" />
        </view>
      </view>

      <view v-else>
        <view v-if="fileLoading" class="flex flex-col items-center py-10">
          <wd-loading />
          <text class="mt-2 text-3 text-white/70">加载中...</text>
        </view>
        <view v-else-if="files.length === 0" class="py-10 text-center text-3 text-white/70">
          暂无文件
        </view>
        <view v-for="file in files" :key="file.id" class="glass-card mb-2 flex items-center p-3" @click="handleDownload(file.id)">
          <wd-icon name="file" size="22px" class="mr-3" />
          <view class="flex-1">
            <text class="text-3 wot-text-text-main">{{ file.filename }}</text>
            <text class="ml-2 text-2 wot-text-text-auxiliary">{{ file.size }}</text>
          </view>
          <wd-icon name="download" size="16px" />
        </view>
      </view>

      <view class="fixed bottom-20 right-5 z-999">
        <view class="glass-fab flex h-14 w-14 items-center justify-center" @click="handleUpload">
          <wd-icon name="upload" size="28px" color="#fff" />
        </view>
      </view>
    </view>

    <wd-popup v-model="showCreateFolderPopup" position="center" custom-style="border-radius: 24px; width: 80%; padding: 24px; background: rgba(255,255,255,0.9); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);">
      <view>
        <view class="mb-4 text-center text-4 font-bold text-gray-800">新建文件夹</view>
        <wd-input v-model="newFolderName" placeholder="请输入文件夹名称" class="mb-4" />
        <view class="flex gap-3">
          <wd-button block @click="showCreateFolderPopup = false">取消</wd-button>
          <wd-button type="primary" block @click="handleCreateFolder">创建</wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
