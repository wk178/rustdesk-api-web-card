<template>
  <div>
    <el-card class="list-query" shadow="hover">
      <el-form inline label-width="80px">
        <el-form-item :label="T('User')">
          <el-select v-model="listQuery.user_id" clearable>
            <el-option
                v-for="item in allUsers"
                :key="item.id"
                :label="item.username"
                :value="item.id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handlerQuery">{{ T('Filter') }}</el-button>
          <el-button type="danger" @click="toBatchDelete">{{ T('BatchDelete') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="list-body" shadow="hover">
      <el-table :data="listRes.list" v-loading="listRes.loading" border @selection-change="handleSelectionChange">
        <el-table-column type="selection" align="center" width="50"/>
        <el-table-column :label="T('Owner')" align="center" min-width="110">
          <template #default="{row}">
            <span v-if="row.user_id"> <el-tag>{{ allUsers?.find(u => u.id === row.user_id)?.username }}</el-tag> </span>
          </template>
        </el-table-column>
        <el-table-column label="来源" align="center" width="110">
          <template #default="{row}">
            <el-tag :type="row.source === 'webadmin' ? 'warning' : 'success'">{{ sourceText(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="设备ID" align="center" min-width="140">
          <template #default="{row}">{{ row.device_id || '-' }}</template>
        </el-table-column>
        <el-table-column label="主机名" align="center" min-width="160" show-overflow-tooltip>
          <template #default="{row}">{{ row.hostname || '-' }}</template>
        </el-table-column>
        <el-table-column label="IP / 平台" align="center" min-width="150">
          <template #default="{row}">{{ [row.ip, row.platform].filter(Boolean).join(' / ') || '-' }}</template>
        </el-table-column>
        <el-table-column prop="created_at" :label="T('CreatedAt')" align="center" min-width="160"/>
        <el-table-column label="最近使用" align="center" min-width="160">
          <template #default="{row}">{{ row.last_used_at ? new Date(row.last_used_at * 1000).toLocaleString() : '-' }}</template>
        </el-table-column>
        <el-table-column :label="T('ExpireTime')" prop="expired_at" align="center" min-width="170">
          <template #default="{row}">
            <el-tag :type="expired(row)?'info':'success'">{{ row.expired_at ? new Date(row.expired_at * 1000).toLocaleString() : '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="T('Actions')" align="center" width="130">
          <template #default="{row}">
            <el-button type="danger" @click="del(row)">{{ T('Logout') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-card class="list-page" shadow="hover">
      <el-pagination background
                     layout="prev, pager, next, sizes, jumper"
                     :page-sizes="[10,20,50,100]"
                     v-model:page-size="listQuery.page_size"
                     v-model:current-page="listQuery.page"
                     :total="listRes.total">
      </el-pagination>
    </el-card>
  </div>
</template>

<script setup>
  import { onActivated, onMounted, ref, watch } from 'vue'
  import { loadAllUsers } from '@/global'
  import { useRepositories } from '@/views/user/token.js'
  import { T } from '@/utils/i18n'

  const { allUsers, getAllUsers } = loadAllUsers()
  getAllUsers()

  const {
    listRes,
    listQuery,
    getList,
    handlerQuery,
    del,
    batchDelete,
  } = useRepositories()

  onMounted(getList)
  onActivated(getList)

  watch(() => listQuery.page, getList)

  watch(() => listQuery.page_size, handlerQuery)
  const sourceText = (row) => {
    if (row.source === 'webadmin') return '网页后台'
    if (row.source === 'webclient') return '网页客户端'
    return '客户端'
  }
  const expired = (row) => {
    const now = new Date().getTime()
    return row.expired_at * 1000 < now
  }

  const multipleSelection = ref([])
  const handleSelectionChange = (val) => {
    multipleSelection.value = val
  }
  const toBatchDelete = () => {
    if (multipleSelection.value.length === 0) {
      return
    }
    batchDelete(multipleSelection.value.map(v => v.id))
  }
</script>

<style scoped lang="scss">
.list-query .el-select {
  --el-select-width: 160px;
}


</style>
