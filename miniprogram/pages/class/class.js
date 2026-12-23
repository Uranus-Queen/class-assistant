const { request, upload, download, toastError } = require('../../utils/request');
const auth = require('../../utils/auth');

function formatDeadline(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localEndOfDayIso(dateText) {
  const [year, month, day] = String(dateText).split('-').map(Number);
  return new Date(year, month - 1, day, 23, 59, 59).toISOString();
}

Page({
  data: {
    classId: 0,
    detail: null,
    forbidden: false,
    isOwner: false,
    tab: 'homework',
    homeworks: [],
    folders: [],
    votes: [],
    notifications: [],
    hwTitle: '',
    hwDesc: '',
    hwExts: '',
    hwNaming: '',
    folderName: '',
    voteTitle: '',
    voteOptions: '',
    voteType: 'single',
    voteAnonymous: false,
    hwDeadline: '',
    notifTitle: '',
    notifContent: '',
    subsMap: {},
    mySubMap: {},
    filesMap: {},
    resultsMap: {},
    statsMap: {},
    pickedMap: {},
  },

  onLoad(query) {
    this.setData({ classId: Number(query.id) });
    wx.showShareMenu({ menus: ['shareAppMessage'] });
  },

  onShow() {
    if (!auth.requireLogin()) return;
    if (this.data.classId) this.loadAll();
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh());
  },

  onShareAppMessage() {
    const code = this.data.detail?.class?.inviteCode || '';
    return {
      title: `邀请你加入${this.data.detail?.class?.name || '班级'}`,
      path: `/pages/classes/classes?invite=${code}`,
    };
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  async loadAll() {
    const classId = this.data.classId;
    try {
      const detail = await request({ url: `/api/class/${classId}` });
      const [hw, fo, vo, no] = await Promise.all([
        request({ url: `/api/class/${classId}/homework` }),
        request({ url: `/api/class/${classId}/resource/folders` }),
        request({ url: `/api/class/${classId}/vote` }),
        request({ url: `/api/class/${classId}/notification` }),
      ]);
      this.setData({
        detail,
        forbidden: false,
        isOwner: detail.my_role === 'owner',
        homeworks: (hw.homeworks || []).map((item) => ({
          ...item,
          deadlineText: formatDeadline(item.deadline),
        })),
        folders: fo.folders || [],
        votes: vo.votes || [],
        notifications: no.notifications || [],
      });
      wx.setNavigationBarTitle({ title: detail.class.name });
    } catch (err) {
      if ((err.message || '').includes('无权限')) {
        this.setData({ forbidden: true, detail: null });
        return;
      }
      toastError(err);
    }
  },

  copyInvite() {
    const code = this.data.detail?.class?.inviteCode;
    if (!code) return;
    wx.setClipboardData({ data: code });
  },

  onHwTitle(e) { this.setData({ hwTitle: e.detail.value }); },
  onHwDesc(e) { this.setData({ hwDesc: e.detail.value }); },
  onHwExts(e) { this.setData({ hwExts: e.detail.value }); },
  onHwNaming(e) { this.setData({ hwNaming: e.detail.value }); },
  onHwDeadline(e) { this.setData({ hwDeadline: e.detail.value }); },
  onFolderName(e) { this.setData({ folderName: e.detail.value }); },
  onVoteTitle(e) { this.setData({ voteTitle: e.detail.value }); },
  onVoteOptions(e) { this.setData({ voteOptions: e.detail.value }); },
  onNotifTitle(e) { this.setData({ notifTitle: e.detail.value }); },
  onNotifContent(e) { this.setData({ notifContent: e.detail.value }); },

  setVoteType(e) {
    this.setData({ voteType: e.currentTarget.dataset.type });
  },

  async createHomework() {
    if (!this.data.hwTitle.trim()) {
      wx.showToast({ title: '请填写作业标题', icon: 'none' });
      return;
    }
    try {
      await request({
        url: `/api/class/${this.data.classId}/homework`,
        method: 'POST',
        data: {
          title: this.data.hwTitle.trim(),
          description: this.data.hwDesc.trim() || undefined,
          allowed_exts: this.data.hwExts.trim() || undefined,
          naming_rule: this.data.hwNaming.trim() || undefined,
          deadline: this.data.hwDeadline ? localEndOfDayIso(this.data.hwDeadline) : undefined,
        },
      });
      this.setData({ hwTitle: '', hwDesc: '', hwExts: '', hwNaming: '', hwDeadline: '' });
      wx.showToast({ title: '作业已发布', icon: 'success' });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  chooseLocalFile() {
    return new Promise((resolve, reject) => {
      wx.chooseMessageFile({
        count: 1,
        type: 'all',
        success: (res) => resolve(res.tempFiles[0]),
        fail: reject,
      });
    });
  },

  async submitHomework(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const file = await this.chooseLocalFile();
      await upload(`/api/homework/${id}/submit`, file);
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.loadAll();
      if (this.data.mySubMap[id] !== undefined) {
        this.loadMySub({ currentTarget: { dataset: { id } } });
      }
    } catch (err) {
      if (err && err.errMsg && err.errMsg.includes('cancel')) return;
      toastError(err);
    }
  },

  async loadSubs(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const data = await request({ url: `/api/homework/${id}/submissions` });
      this.setData({ [`subsMap.${id}`]: data.submissions || [] });
    } catch (err) {
      toastError(err);
    }
  },

  async loadMySub(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const data = await request({ url: `/api/homework/${id}/my` });
      this.setData({ [`mySubMap.${id}`]: data.submission || null });
      if (!data.submission) {
        wx.showToast({ title: '尚未提交', icon: 'none' });
      }
    } catch (err) {
      toastError(err);
    }
  },

  downloadSub(e) {
    const { id, name } = e.currentTarget.dataset;
    download(`/api/homework/submission/${id}/download`, name).catch(toastError);
  },

  async createFolder() {
    if (!this.data.folderName.trim()) {
      wx.showToast({ title: '请填写文件夹名称', icon: 'none' });
      return;
    }
    try {
      await request({
        url: `/api/class/${this.data.classId}/resource/folders`,
        method: 'POST',
        data: { name: this.data.folderName.trim() },
      });
      this.setData({ folderName: '' });
      wx.showToast({ title: '文件夹已创建', icon: 'success' });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  async loadFiles(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const data = await request({ url: `/api/resource/folder/${id}/files` });
      this.setData({ [`filesMap.${id}`]: data.files || [] });
    } catch (err) {
      toastError(err);
    }
  },

  async uploadResource(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const file = await this.chooseLocalFile();
      await upload(`/api/resource/folder/${id}/files`, file);
      wx.showToast({ title: '上传成功', icon: 'success' });
      this.loadFiles({ currentTarget: { dataset: { id } } });
    } catch (err) {
      if (err && err.errMsg && err.errMsg.includes('cancel')) return;
      toastError(err);
    }
  },

  downloadFile(e) {
    const { id, name } = e.currentTarget.dataset;
    download(`/api/resource/file/${id}/download`, name).catch(toastError);
  },

  toggleAnonymous() {
    this.setData({ voteAnonymous: !this.data.voteAnonymous });
  },

  async createVote() {
    const options = this.data.voteOptions
      .split(/[,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!this.data.voteTitle.trim() || options.length < 2) {
      wx.showToast({ title: '请填写标题和至少两个选项', icon: 'none' });
      return;
    }
    try {
      await request({
        url: `/api/class/${this.data.classId}/vote`,
        method: 'POST',
        data: {
          title: this.data.voteTitle.trim(),
          type: this.data.voteType,
          anonymous: this.data.voteAnonymous,
          options,
        },
      });
      this.setData({ voteTitle: '', voteOptions: '', voteType: 'single', voteAnonymous: false });
      wx.showToast({ title: '投票已发起', icon: 'success' });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  async pickOption(e) {
    const { vote, index, multiple, voted } = e.currentTarget.dataset;
    if (Number(voted)) return;
    const idx = Number(index);
    if (Number(multiple)) {
      const current = this.data.pickedMap[vote] || {};
      this.setData({ [`pickedMap.${vote}.${idx}`]: !current[idx] });
      return;
    }
    await this.castVote(vote, [idx]);
  },

  submitMulti(e) {
    const vote = e.currentTarget.dataset.vote;
    const picked = this.data.pickedMap[vote] || {};
    const indexes = Object.keys(picked)
      .filter((key) => picked[key])
      .map((key) => Number(key));
    this.castVote(vote, indexes);
  },

  async castVote(voteId, indexes) {
    if (!indexes.length) {
      wx.showToast({ title: '请至少选择一个选项', icon: 'none' });
      return;
    }
    try {
      await request({
        url: `/api/vote/${voteId}/cast`,
        method: 'POST',
        data: { option_indexes: indexes },
      });
      wx.showToast({ title: '投票成功', icon: 'success' });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  async showResults(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const data = await request({ url: `/api/vote/${id}/results` });
      this.setData({ [`resultsMap.${id}`]: data.results || [] });
    } catch (err) {
      toastError(err);
    }
  },

  async createNotification() {
    if (!this.data.notifTitle.trim()) {
      wx.showToast({ title: '请填写通知标题', icon: 'none' });
      return;
    }
    try {
      await request({
        url: `/api/class/${this.data.classId}/notification`,
        method: 'POST',
        data: {
          title: this.data.notifTitle.trim(),
          content: this.data.notifContent.trim() || undefined,
        },
      });
      this.setData({ notifTitle: '', notifContent: '' });
      wx.showToast({ title: '通知已发布', icon: 'success' });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  async markRead(e) {
    try {
      await request({
        url: `/api/notification/${e.currentTarget.dataset.id}/read`,
        method: 'POST',
      });
      this.loadAll();
    } catch (err) {
      toastError(err);
    }
  },

  async loadStats(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const data = await request({ url: `/api/notification/${id}/stats` });
      this.setData({ [`statsMap.${id}`]: data });
    } catch (err) {
      toastError(err);
    }
  },
});
