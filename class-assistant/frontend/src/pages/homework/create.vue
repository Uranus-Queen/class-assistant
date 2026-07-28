<script setup lang="ts">
definePage({
  name: 'homework-create',
  style: { navigationBarTitleText: '发布作业' },
})

const router = useRouter()
const route = useRoute()
const toast = useGlobalToast()

const classId = computed(() => route.query.classId as string)

const namingRules = ['学号+姓名', '学号+姓名+作业名', '自定义']
const fileTypeOptions = [
  { label: 'PDF', value: 'pdf' },
  { label: 'Word', value: 'docx' },
  { label: 'ZIP', value: 'zip' },
  { label: '图片', value: 'jpg' },
  { label: 'PNG', value: 'png' },
  { label: 'PPT', value: 'pptx' },
]

const form = reactive({
  title: '',
  description: '',
  naming_rule: namingRules[0],
  allowed_exts: [] as string[],
  deadline: '',
})

const loading = ref(false)
const showDeadlinePicker = ref(false)

function onDeadlineConfirm({ value }: any) {
  form.deadline = value
  showDeadlinePicker.value = false
}

async function handleSubmit() {
  if (!form.title) {
    toast.warning('请输入作业标题')
    return
  }
  loading.value = true
  try {
    await classApi.createHomework(classId.value, {
      title: form.title,
      description: form.description,
      naming_rule: form.naming_rule,
      allowed_exts: form.allowed_exts,
      deadline: form.deadline,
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
    <wd-navbar title="发布作业" left-arrow @click-left="router.back()" />

    <view class="p-4">
      <wd-cell-group border custom-class="mb-4">
        <wd-input v-model="form.title" label="作业标题" placeholder="请输入作业标题" clearable required />
        <wd-input v-model="form.description" label="作业描述" placeholder="请输入作业描述(选填)" clearable type="textarea" />
      </wd-cell-group>

      <wd-cell-group border custom-class="mb-4">
        <wd-cell title="命名规则">
          <wd-radio-group v-model="form.naming_rule" inline>
            <wd-radio v-for="r in namingRules" :key="r" :value="r">{{ r }}</wd-radio>
          </wd-radio-group>
        </wd-cell>
      </wd-cell-group>

      <wd-cell-group border custom-class="mb-4">
        <wd-cell title="允许的文件类型">
          <wd-checkbox-group v-model="form.allowed_exts">
            <wd-checkbox v-for="f in fileTypeOptions" :key="f.value" :value="f.value">{{ f.label }}</wd-checkbox>
          </wd-checkbox-group>
        </wd-cell>
      </wd-cell-group>

      <wd-cell-group border custom-class="mb-4">
        <wd-cell title="截止时间" :value="form.deadline || '请选择'" is-link @click="showDeadlinePicker = true" />
      </wd-cell-group>

      <wd-datetime-picker
        v-model="showDeadlinePicker"
        type="datetime"
        @confirm="onDeadlineConfirm"
      />

      <wd-button type="primary" block :loading="loading" @click="handleSubmit">
        发布作业
      </wd-button>
    </view>
  </view>
</template>
