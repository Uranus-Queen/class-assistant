<script setup lang="ts">
definePage({
  name: 'class-create',
  style: { navigationBarTitleText: '创建班级' },
})

const router = useRouter()
const toast = useGlobalToast()

const form = reactive({
  name: '',
  school: '',
  department: '',
  grade: '',
})

const loading = ref(false)
const inviteCode = ref('')

async function handleSubmit() {
  if (!form.name) {
    toast.warning('请输入班级名称')
    return
  }
  if (!form.school) {
    toast.warning('请输入学校名称')
    return
  }
  loading.value = true
  try {
    const res = await classApi.createClass(form).send()
    const data = (res as any)?.data ?? res
    inviteCode.value = data.invite_code || ''
    toast.success('创建成功')
  }
  catch { /* handled by alova */ }
  finally { loading.value = false }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="创建班级" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <wd-cell-group border custom-class="mb-4">
        <wd-input
          v-model="form.name"
          label="班级名称"
          placeholder="请输入班级名称"
          clearable
          required
        />
        <wd-input
          v-model="form.school"
          label="学校名称"
          placeholder="请输入学校名称"
          clearable
          required
        />
        <wd-input
          v-model="form.department"
          label="院系"
          placeholder="请输入院系(选填)"
          clearable
        />
        <wd-input
          v-model="form.grade"
          label="年级"
          placeholder="请输入年级(选填)"
          clearable
        />
      </wd-cell-group>

      <wd-button type="primary" block :loading="loading" @click="handleSubmit">
        创建班级
      </wd-button>

      <view v-if="inviteCode" class="glass-card mt-4 p-4 text-center">
        <view class="mb-2 text-4 font-bold text-green-300">
          创建成功!
        </view>
        <view class="text-3 text-white/70">
          邀请码
        </view>
        <view class="mt-1 text-6 font-bold tracking-widest text-white">
          {{ inviteCode }}
        </view>
        <view class="mt-2 text-2.5 text-white/50">
          将此邀请码分享给同学即可加入班级
        </view>
        <wd-button type="info" size="small" class="mt-3" @click="router.back()">
          返回
        </wd-button>
      </view>
    </view>
  </view>
</template>
