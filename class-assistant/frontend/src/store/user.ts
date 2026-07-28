import { defineStore } from 'pinia'
import { classApi, setApiToken } from '@/api/index'

interface ClassInfo {
  id: string
  name: string
  school: string
  department: string
  grade: string
  invite_code: string
  member_count?: number
}

interface UserInfo {
  id: string
  openid: string
  nickname: string
  avatar: string
  role?: string
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: null as UserInfo | null,
    classes: [] as ClassInfo[],
  }),

  getters: {
    isLoggedIn: state => !!state.token,
    classCount: state => state.classes.length,
  },

  actions: {
    async login(openid: string, nickname: string, avatar: string) {
      const res = await classApi.login(openid, nickname, avatar).send()
      const data = (res as any)?.data ?? res
      this.token = data.token
      this.userInfo = data.user
      setApiToken(this.token)
    },

    logout() {
      this.token = ''
      this.userInfo = null
      this.classes = []
      setApiToken('')
      uni.removeStorageSync('user')
    },

    async fetchInfo() {
      const res = await classApi.getUserInfo().send()
      const data = (res as any)?.data ?? res
      this.userInfo = data.user
      this.classes = data.classes || []
    },

    setClasses(classes: ClassInfo[]) {
      this.classes = classes
    },

    restoreToken() {
      const stored = uni.getStorageSync('user')
      if (stored?.token) {
        this.token = stored.token
        setApiToken(this.token)
      }
    },
  },
})
