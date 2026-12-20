<template>
  <div style="padding:16px">
    <el-row :gutter="12">
      <el-col :span="6"><el-card>在线设备<div class="num">{{ d.online_devices ?? '-' }}</div><div class="sub">已注册 {{ d.registered_devices ?? '-' }} 台</div></el-card></el-col>
      <el-col :span="6"><el-card>用户总数<div class="num">{{ d.users_total ?? '-' }}</div><div class="sub">启用 {{ d.users_enabled ?? '-' }} · 停用 {{ d.users_disabled ?? '-' }}</div></el-card></el-col>
      <el-col :span="6"><el-card>7 天内到期<div class="num">{{ d.expire_within_7d ?? '-' }}</div><div class="sub">已过期 {{ d.expired ?? '-' }} 个账号</div></el-card></el-col>
      <el-col :span="6"><el-card>今日连接<div class="num">{{ d.today_conns ?? '-' }}</div><div class="sub">历史累计 {{ d.total_conns ?? '-' }} 次</div></el-card></el-col>
    </el-row>

    <el-row :gutter="12" style="margin-top:12px">
      <el-col :span="12">
        <el-card>
          <template #header>账号到期分布</template>
          <div v-if="d.expiry_distribution" class="dist">
            <div>已过期：{{ d.expiry_distribution.expired }}</div>
            <div>7 天内到期：{{ d.expiry_distribution.within_7d }}</div>
            <div>30 天内到期：{{ d.expiry_distribution.within_30d }}</div>
            <div>30 天以上：{{ d.expiry_distribution.over_30d }}</div>
            <div>永久有效：{{ d.expiry_distribution.permanent }}</div>
          </div>
          <div v-if="d.card_stats" class="dist" style="margin-top:10px">
            卡密：总数 {{ d.card_stats.total }} · 未使用 {{ d.card_stats.unused }} · 已使用 {{ d.card_stats.used }} · 已作废 {{ d.card_stats.void }}
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>即将到期（7 天内）</template>
          <el-table :data="d.expiring_soon || []" size="small">
            <el-table-column prop="username" label="用户名" />
            <el-table-column label="到期时间"><template #default="{ row }">{{ fmt(row.expire_at) }}</template></el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" style="margin-top:12px">
      <el-col :span="12">
        <el-card>
          <template #header>最近 30 天连接 / 登录趋势</template>
          <div class="trend">
            <div v-for="t in (d.trend_30d || [])" :key="t.day" class="bar-wrap" :title="`${t.day} 连接${t.conns} 登录${t.logins}`">
              <div class="bar" :style="{ height: barH(t.conns) }"></div>
              <div class="bar login" :style="{ height: barH(t.logins) }"></div>
            </div>
          </div>
          <div class="sub">蓝=连接 绿=登录，悬停看数值</div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>最近连接</template>
          <el-table :data="d.recent_conns || []" size="small">
            <el-table-column prop="peer_id" label="设备ID" />
            <el-table-column prop="from_peer" label="来源" />
            <el-table-column prop="ip" label="IP" />
            <el-table-column prop="created_at" label="时间" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { dashboard } from '@/api/card'

const d = ref({})
const fmt = ts => ts ? new Date(ts * 1000).toLocaleString() : '永久有效'
const maxTrend = computed(() => Math.max(1, ...(d.value.trend_30d || []).flatMap(t => [t.conns, t.logins])))
const barH = n => Math.max(2, Math.round(n / maxTrend.value * 90)) + 'px'
onMounted(async () => {
  const res = await dashboard()
  d.value = res.data || {}
})
</script>

<style scoped>
.num { font-size:26px; font-weight:600; margin:6px 0 2px; }
.sub { color:#909399; font-size:12px; }
.dist { line-height:1.9; font-size:14px; }
.trend { display:flex; align-items:flex-end; gap:2px; height:100px; }
.bar-wrap { flex:1; display:flex; align-items:flex-end; gap:1px; height:100%; }
.bar { flex:1; background:#409eff; min-height:2px; }
.bar.login { background:#67c23a; }
</style>
