<script setup lang="ts">
import emailjs from '@emailjs/browser'

// Workspace 4, Contact: one screen. The hello (email to copy, phone), a message form (EmailJS, the same
// account and template as before), and Tim's Cal.com calendar embedded in its own window, scrollable inside,
// loaded once the window comes near the screen. The footer follows, without its closing question.
const { t, lang } = useLang()
useHead({ title: () => t('Contact · Tim Lacault', 'Contact · Tim Lacault') })

const EMAIL = 'lacault.tim@gmail.com'
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  try { await navigator.clipboard.writeText(EMAIL) } catch { location.href = `mailto:${EMAIL}`; return }
  copied.value = true
  clearTimeout(copyTimer); copyTimer = setTimeout(() => { copied.value = false }, 1800)
}

// Calendar: embedded when its window first nears the screen.
const calEl = useTemplateRef<HTMLElement>('cal')
const calReady = ref(false)
onMounted(() => {
  const el = calEl.value
  if (!el) return
  const io = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return
    io.disconnect()
    calInline(el)
    // the embed adds its iframe and shows it when the calendar has loaded
    const mo = new MutationObserver(() => { if (el.querySelector('iframe')) { mo.disconnect(); setTimeout(() => { calReady.value = true }, 900) } })
    mo.observe(el, { childList: true, subtree: true })
  }, { rootMargin: '200px' })
  io.observe(el)
  onBeforeUnmount(() => io.disconnect())
})

// Form
const form = reactive({ from_name: '', reply_to: '', message: '' })
const errors = reactive({ from_name: false, reply_to: false, message: false })
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
async function send() {
  if (status.value === 'sending') return
  errors.from_name = !form.from_name.trim()
  errors.reply_to = !/^\S+@\S+\.\S+$/.test(form.reply_to.trim())
  errors.message = !form.message.trim()
  if (errors.from_name || errors.reply_to || errors.message) return
  status.value = 'sending'
  try {
    await emailjs.send('service_hxniaw4', 'template_nn6a8mb', { ...form, subject: `timlacault.dev: message from ${form.from_name} (${lang.value})` }, 'foVHr7K1XuV3pMbRN')
    status.value = 'sent'
    Object.assign(form, { from_name: '', reply_to: '', message: '' })
  } catch {
    status.value = 'error'
  }
}
watch(form, () => { if (status.value === 'sent' || status.value === 'error') status.value = 'idle' })
</script>

<template>
  <div class="contact">
    <section class="screen">
      <Win field="arcs" class="c-hello" active>
        <div class="c-hello-in">
          <p class="chrome eyebrow" v-reveal.rise="0">{{ t('Contact', 'Contact') }}</p>
          <h1 class="display c-h" v-reveal.rise="1">{{ t('Let’s talk.', 'Parlons-en.') }}</h1>
          <p class="c-lede" v-reveal.rise="2">{{ t('A website for your business, an internship, or just a question. French or English, both work.', 'Un site pour votre activité, un stage, ou juste une question. En français ou en anglais.') }}</p>
          <div class="c-actions" v-reveal.rise="3">
            <button class="pill primary copy" type="button" :aria-label="t(`Copy ${EMAIL}`, `Copier ${EMAIL}`)" @click="copy">
              <span class="copy-t" :class="{ gone: copied }">{{ EMAIL }}</span>
              <span class="copy-t done" :class="{ gone: !copied }" aria-live="polite">{{ copied ? t('Copied', 'Copié') : '' }}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path v-if="!copied" d="M9 9h10v11H9zM5 15V4h10" />
                <path v-else d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </button>
            <a class="pill" href="tel:+33652300510">06 52 30 05 10</a>
          </div>
        </div>
      </Win>

      <Win class="c-form" :order="1">
        <form class="form" novalidate @submit.prevent="send">
          <div class="row">
            <label class="field" :class="{ bad: errors.from_name }">
              <span class="chrome">{{ t('Your name', 'Votre nom') }}</span>
              <input v-model="form.from_name" name="name" autocomplete="name" :aria-invalid="errors.from_name" @input="errors.from_name = false">
            </label>
            <label class="field" :class="{ bad: errors.reply_to }">
              <span class="chrome">{{ errors.reply_to ? t('An email I can answer', 'Un email où vous répondre') : t('Your email', 'Votre email') }}</span>
              <input v-model="form.reply_to" name="email" type="email" autocomplete="email" inputmode="email" :aria-invalid="errors.reply_to" @input="errors.reply_to = false">
            </label>
          </div>
          <label class="field grow" :class="{ bad: errors.message }">
            <span class="chrome">{{ t('Your project, your question', 'Votre projet, votre question') }}</span>
            <textarea v-model="form.message" name="message" :aria-invalid="errors.message" data-lenis-prevent @input="errors.message = false" />
          </label>
          <div class="send">
            <p class="chrome state" aria-live="polite">
              <template v-if="status === 'sent'">{{ t('Sent. I’ll answer by email.', 'Envoyé. Je réponds par email.') }}</template>
              <template v-else-if="status === 'error'">{{ t(`It didn’t go through. Write to ${EMAIL}.`, `L’envoi a échoué. Écrivez à ${EMAIL}.`) }}</template>
            </p>
            <button class="pill accent" type="submit" :disabled="status === 'sending'">
              {{ status === 'sending' ? t('Sending…', 'Envoi…') : t('Send', 'Envoyer') }}<Arrow />
            </button>
          </div>
        </form>
      </Win>

      <Win class="c-cal" :order="2">
        <div class="cal-head">
          <svg class="cal-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="SOCIAL.cal" /></svg>
          <p class="cal-t">{{ t('Book a 30-minute call', 'Réserver un appel de 30 minutes') }}</p>
          <a class="chrome cal-out" :href="`https://cal.com/${CAL_LINK}`" target="_blank" rel="noopener">cal.com<Arrow out /></a>
        </div>
        <div class="cal-body" data-lenis-prevent>
          <div ref="cal" class="cal-embed" :class="{ ready: calReady }" />
          <div class="cal-wait chrome" :class="{ gone: calReady }" aria-hidden="true"><span class="dot" />{{ t('Loading the calendar', 'Chargement du calendrier') }}</div>
        </div>
      </Win>
    </section>
  </div>
</template>

<style scoped>
.screen {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: var(--gap); height: calc(100dvh - var(--gap-out) * 2); min-height: 640px;
}
.c-hello { grid-column: 1 / 8; grid-row: 1 / 4; }
.c-form { grid-column: 1 / 8; grid-row: 4 / 7; }
.c-cal { grid-column: 8 / 13; grid-row: 1 / 7; }

.c-hello-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: start; gap: 16px; padding: clamp(24px, 3vw, 44px); }
.eyebrow { color: var(--fg-2); margin-bottom: auto; }
.c-h { font-size: clamp(3rem, 6.4vw, 7rem); color: var(--key); }
.c-lede { max-width: 40ch; font-size: clamp(17px, 1.3vw, 20px); line-height: 1.4; color: var(--fg); text-wrap: pretty; }
.c-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
.copy { display: inline-grid; grid-template-columns: auto auto; }
.copy-t { grid-area: 1 / 1; transition: opacity .25s, translate .35s var(--ease-out); }
.copy-t.gone { opacity: 0; translate: 0 -8px; }
.copy-t.done { justify-self: start; }
.copy svg { grid-area: 1 / 2; width: 17px; height: 17px; }

.form { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(18px, 2vw, 28px); }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.field { display: grid; gap: 7px; }
.field.grow { flex: 1; grid-template-rows: auto 1fr; min-height: 0; }
.field > span { color: var(--fg-2); transition: color .2s; }
.field.bad > span { color: #ff8a80; }
input, textarea {
  width: 100%; border: 0; border-radius: 12px; padding: 13px 15px; resize: none;
  background: var(--raised); color: var(--fg); font: 500 16px/1.45 var(--sans);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .06); transition: box-shadow .2s, background-color .2s;
}
textarea { height: 100%; min-height: 90px; }
input:hover, textarea:hover { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .14); }
input:focus, textarea:focus { outline: none; background: #232327; box-shadow: inset 0 0 0 1.5px var(--key); }
.field.bad input, .field.bad textarea { box-shadow: inset 0 0 0 1.5px #ff8a80; }
.send { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.state { color: var(--fg-2); }
.pill:disabled { opacity: .7; cursor: progress; }

.c-cal :deep(.win) { display: flex; flex-direction: column; }
.cal-head { display: flex; align-items: center; gap: 10px; padding: 16px 18px; border-bottom: 1px solid var(--hair); }
.cal-mark { width: 18px; height: 18px; color: var(--key); flex: none; }
.cal-t { font-weight: 700; }
.cal-out { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; color: var(--fg-2); text-decoration: none; }
.cal-out:hover { color: var(--fg); }
.cal-out svg { width: 14px; height: 14px; }
.cal-body { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; }
.cal-embed { min-height: 100%; opacity: 0; transition: opacity .6s var(--ease-out); }
.cal-embed.ready { opacity: 1; }
.cal-wait { position: absolute; inset: 0; display: grid; place-content: center; grid-auto-flow: column; align-items: center; gap: 10px; color: var(--fg-2); transition: opacity .4s; pointer-events: none; }
.cal-wait.gone { opacity: 0; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--key); animation: pulse 1.1s var(--ease-io) infinite alternate; }
@keyframes pulse { from { scale: .6; opacity: .4; } to { scale: 1.2; opacity: 1; } }

@media (max-width: 1023px) {
  .screen { height: auto; min-height: 0; grid-template-rows: none; }
  .c-hello { grid-column: 1 / -1; grid-row: auto; height: 62vh; }
  .c-form { grid-column: 1 / -1; grid-row: auto; height: 460px; }
  .c-cal { grid-column: 1 / -1; grid-row: auto; height: 640px; }
}
@media (max-width: 767px) {
  .row { grid-template-columns: 1fr; }
  .c-form { height: 540px; }
}
</style>
