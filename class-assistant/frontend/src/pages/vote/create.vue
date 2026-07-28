<script setup lang="ts">
definePage({
  name: 'vote-create',
  style: { navigationBarTitleText: '发起投票' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const classId = computed(() => route.query.classId as string)

const form = reactive({
  title: '',
  description: '',
  type: 'single' as 'single' | 'multiple',
  anonymous: false,
  options: ['', ''],
  deadline: '',
})

const loading = ref(false)
const showDeadlinePicker = ref(false)

function addOption() {
  form.options.push('')
}

function removeOption(index: number) {
  if (form.options.length > 2) {
    form.options.splice(index, 1)
  }
}

function onDeadlineConfirm({ value }: any) {
  form.deadline = value
  showDeadlinePicker.value = false
}

async function handleSubmit() {
  if (!form.title) { toast.warning('请输入投票标题'); return }
  const validOptions = form.options.filter(o => o.trim())
  if (validOptions.length < 2) { toast.warning('请至少填写2个选项'); return }

  loading.value = true
  try {
    await classApi.createVote(classId.value, {
      title: form.title,
      description: form.description,
      type: form.type,
      anonymous: form.anonymous,
      options: validOptions,
      deadline: form.deadline,
    }).send()
    toast.success('发起成功')
    setTimeout(() => router.back(), 1000)
  }
  catch { /* handled */ }
  finally { loading.value = false }
}
</script>

<template>
  <view class="page-container min-h-screen py-3">
    <wd-navbar title="发起投票" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <wd-cell-group border custom-class="mb-4">
        <wd-input v-model="form.title" label="投票标题" placeholder="请输入投票标题" clearable required />
        <wd-input v-model="form.description" label="投票描述" placeholder="请输入投票描述(选填)" clearable type="textarea" />
      </wd-cell-group>

      <wd-cell-group border custom-class="mb-4">
        <wd-cell title="投票类型">
          <view class="flex gap-4">
            <text :class="form.type === 'single' ? 'text-white font-bold' : 'text-white/50'" @click="form.type = 'single'">单选</text>
            <text :class="form.type === 'multiple' ? 'text-white font-bold' : 'text-white/50'" @click="form.type = 'multiple'">多选</text>
          </view>
        </wd-cell>
        <wd-cell title="匿名投票">
          <wd-switch v-model="form.anonymous" size="18px" />
        </wd-cell>
      </wd-cell-group>

      <view class="glass-card mb-4 p-4">
        <view class="mb-3 flex items-center justify-between">
          <text class="text-4 font-bold wot-text-text-main">选项</text>
          <wd-button size="small" @click="addOption">添加选项</wd-button>
        </view>
        <view v-for="(opt, idx) in form.options" :key="idx" class="mb-2 flex items-center gap-2">
          <text class="text-3 wot-text-text-secondary w-8">{{ idx + 1 }}.</text>
          <wd-input v-model="form.options[idx]" :placeholder="`选项 ${idx + 1}`" class="flex-1" />
          <wd-icon v-if="form.options.length > 2" name="close" size="18px" @click="removeOption(idx)" />
        </view>
      </view>

      <wd-cell-group border custom-class="mb-4">
        <wd-cell title="截止时间" :value="form.deadline || '请选择'" is-link @click="showDeadlinePicker = true" />
      </wd-cell-group>

      <wd-datetime-picker
        v-model="showDeadlinePicker"
        type="datetime"
        @confirm="onDeadlineConfirm"
      />

      <wd-button type="primary" block :loading="loading" @click="handleSubmit">
        发起投票
      </wd-button>
    </view>
  </view>
</template>
