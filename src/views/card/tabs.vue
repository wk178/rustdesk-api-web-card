<template>
  <div style="padding:16px">
    <el-card>
      <template #header>前台「卡密兑换中心」五个标签页的名称与内容，保存后立即生效</template>
      <div class="hint">名称最多 20 字，内容最多 5000 字，纯文本、保留换行。名称或内容留空保存会自动恢复默认文案；最新公告内容留空则前台显示「暂无公告」。卡密购买页的微信/支付宝二维码图片不在此处修改。</div>
      <div v-for="tab in tabs" :key="tab.key" class="tab-edit">
        <div class="tab-edit-head">
          <el-input v-model="tab.name" :maxlength="20" show-word-limit style="width:260px" :placeholder="tab.default_name" />
          <el-button @click="restoreTab(tab)">恢复默认</el-button>
        </div>
        <el-input v-model="tab.content" type="textarea" :rows="6" :maxlength="5000" show-word-limit
          :placeholder="tab.key === 'announcement' ? '填写公告内容，留空则前台显示「暂无公告」' : '留空保存自动恢复默认文案'" />
      </div>
      <el-button type="primary" :loading="tabsLoading" @click="saveTabs">保存全部标签页文案</el-button>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getCardTabs, saveCardTabs } from '@/api/card'

const tabs = ref([])
const tabsLoading = ref(false)
function restoreTab (tab) {
  tab.name = tab.default_name
  tab.content = tab.default_content
}
async function saveTabs () {
  tabsLoading.value = true
  try {
    const res = await saveCardTabs({ tabs: tabs.value.map(t => ({ key: t.key, name: t.name, content: t.content })) })
    tabs.value = res.data.tabs || tabs.value
    ElMessage.success('标签页文案已保存，前台立即生效')
  } finally { tabsLoading.value = false }
}
onMounted(async () => { try { const r = await getCardTabs(); tabs.value = r.data.tabs || [] } catch (e) {} })
</script>

<style scoped>
.hint { color:#909399; font-size:13px; margin-bottom:10px; }
.tab-edit { margin-bottom:16px; }
.tab-edit-head { display:flex; gap:8px; align-items:center; margin-bottom:8px; }
</style>
