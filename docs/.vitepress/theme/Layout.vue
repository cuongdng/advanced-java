<template>
  <Layout>
    <template #doc-footer-before>
      <div class="author-attribution-box">
        <template v-if="lang === 'en-US'">
          <strong>Attribution &amp; Original Repository:</strong>
          This English edition is translated from
          <a href="https://github.com/doocs/advanced-java" target="_blank" rel="noopener">doocs/advanced-java</a>
          (produced by the <a href="https://github.com/doocs" target="_blank" rel="noopener">Doocs</a> technical community; original content primarily by <strong>Zhonghua Shishan (中华石杉)</strong>),
          shared under the
          <a href="https://github.com/doocs/advanced-java/blob/main/LICENSE" target="_blank" rel="noopener">CC-BY-SA-4.0</a>
          license.
        </template>
        <template v-else>
          <strong>原作者与出处说明：</strong>
          本项目原仓库为
          <a href="https://github.com/doocs/advanced-java" target="_blank" rel="noopener">doocs/advanced-java</a>
          （由 <a href="https://github.com/doocs" target="_blank" rel="noopener">Doocs</a> 技术社区整理维护，主要内容来自原作者<strong>中华石杉</strong>），基于
          <a href="https://github.com/doocs/advanced-java/blob/main/LICENSE" target="_blank" rel="noopener">CC-BY-SA-4.0</a>
          协议开源共享。
        </template>
      </div>
    </template>
  </Layout>
</template>

<script setup>
import { useData } from 'vitepress';
import DefaultTheme from 'vitepress/theme';

const { Layout } = DefaultTheme;
const { lang } = useData();
</script>

<style scoped>
.author-attribution-box {
  margin-top: 32px;
  padding: 14px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  line-height: 1.6;
}

.author-attribution-box a {
  color: var(--vp-c-brand-1);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
