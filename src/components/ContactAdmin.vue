<template>
  <!-- The administrator's email; clicking it opens a new Gmail message to
       them. It sits inside a sentence. -->
  <a
    :href="adminEmailLink(subject)"
    target="_blank"
    rel="noopener noreferrer"
    class="contact-admin"
  >
    <span class="contact-admin__email">{{ ADMIN_CONTACT_EMAIL }}</span>
    <q-tooltip>Write to the administrator in Gmail</q-tooltip>
  </a>
</template>

<script setup>
import { ADMIN_CONTACT_EMAIL, adminEmailLink } from '../data/contact.js'

defineProps({
  // Subject of the Gmail message, so the admin sees what it's about
  subject: { type: String, default: 'MSU SDVS' }
})
</script>

<style scoped>
.contact-admin {
  color: #800000;
  font-weight: 600;
  text-decoration: none;
}

.contact-admin:hover .contact-admin__email {
  text-decoration: underline;
}

.contact-admin__email {
  word-break: break-all;
}
</style>
