<script setup lang="ts">
import emailjs from '@emailjs/browser'

// Workspace 4, Contact: one screen.
//   hello (left, top): the question, email to copy, phone.
//   form (right, full height): name, email, then optional company and website, what it's about, the message.
//     Sent through EmailJS (same account and template as before): the optional fields ride in the message.
//   calendar (left, bottom): Tim's Cal.com booking page in a plain iframe, scrolling inside its window. No
//     embed script, so nothing can open on its own; it loads once the window nears the screen.
//   here & now (middle, bottom): Bordeaux time and what Tim is open to.
// The footer follows, without its closing question.
const { t, lang } = useLang()
useHead({ title: () => t('Contact · Tim Lacault', 'Contact · Tim Lacault') })
const presence = usePresence()

const EMAIL = 'lacault.tim@gmail.com'
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  try { await navigator.clipboard.writeText(EMAIL) } catch { location.href = `mailto:${EMAIL}`; return }
  copied.value = true
  clearTimeout(copyTimer); copyTimer = setTimeout(() => { copied.value = false }, 1800)
}

// Calendar: the iframe gets its src once the window nears the screen; shown when it has loaded.
const calWin = useTemplateRef<HTMLElement>('calWin')
const calSrc = ref('')
const calReady = ref(false)
onMounted(() => {
  const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { calSrc.value = CAL_PAGE; io.disconnect() } }, { rootMargin: '300px' })
  if (calWin.value) io.observe(calWin.value)
  onBeforeUnmount(() => io.disconnect())
})

// Form
const topics = computed(() => [
  { id: 'website', label: t('A website', 'Un site') },
  { id: 'internship', label: t('An internship', 'Un stage') },
  { id: 'other', label: t('Something else', 'Autre chose') },
])
const form = reactive({ from_name: '', reply_to: '', company: '', website: '', topic: 'website', message: '' })
const errors = reactive({ from_name: false, reply_to: false, message: false })
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
const sentTo = ref('')
async function send() {
  if (status.value === 'sending') return
  errors.from_name = !form.from_name.trim()
  errors.reply_to = !/^\S+@\S+\.\S+$/.test(form.reply_to.trim())
  errors.message = !form.message.trim()
  if (errors.from_name || errors.reply_to || errors.message) {
    document.querySelector<HTMLElement>('.form [aria-invalid="true"]')?.focus()
    return
  }
  status.value = 'sending'
  const topic = topics.value.find((x) => x.id === form.topic)?.label ?? form.topic
  const extra = [`Topic: ${topic}`, form.company.trim() && `Company: ${form.company.trim()}`, form.website.trim() && `Website: ${form.website.trim()}`].filter(Boolean).join('\n')
  try {
    await emailjs.send('service_hxniaw4', 'template_nn6a8mb', {
      from_name: form.from_name, reply_to: form.reply_to, message: `${form.message}\n\n${extra}`,
      subject: `timlacault.dev: ${topic.toLowerCase()} — ${form.from_name}${form.company ? ` (${form.company})` : ''}`,
    }, 'foVHr7K1XuV3pMbRN')
    sentTo.value = form.from_name.trim().split(' ')[0]!
    status.value = 'sent'
    Object.assign(form, { from_name: '', reply_to: '', company: '', website: '', topic: 'website', message: '' })
  } catch {
    status.value = 'error'
  }
}
const again = () => { status.value = 'idle' }
</script>

<template>
  <div class="contact">
    <section class="screen">
      <Win field="arcs" class="c-hello" active cover>
        <Mark3D :ramp="workspaces[3]!.ramp" mode="hero" aside />
        <div class="c-hello-in">
          <p class="chrome eyebrow" v-reveal.rise="0">{{ t('Contact', 'Contact') }}</p>
          <h1 class="display c-h" v-reveal.rise="1">{{ t('Let’s talk.', 'Parlons-en.') }}</h1>
          <p class="c-lede" v-reveal.rise="2">{{ t('A website for your business, an internship, or just a question. French or English, both work.', 'Un site pour votre activité, un stage, ou juste une question. En français ou en anglais.') }}</p>
          <div class="c-actions" v-reveal.rise="3">
            <button class="pill primary copy" type="button" :aria-label="t(`Copy ${EMAIL}`, `Copier ${EMAIL}`)" @click="copy">
              <span class="copy-t" :class="{ gone: copied }">{{ EMAIL }}</span>
              <span class="copy-t" :class="{ gone: !copied }" aria-live="polite">{{ copied ? t('Copied', 'Copié') : '' }}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path v-if="!copied" d="M9 9h10v11H9zM5 15V4h10" />
                <path v-else d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </button>
            <a class="pill" href="tel:+33652300510">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 6.4 6.4l1.5-2.3 4.6 1.8V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5Z" /></svg>
              06 52 30 05 10
            </a>
          </div>
        </div>
      </Win>

      <!-- Message -->
      <Win class="c-form" :order="1">
        <Transition name="swap" mode="out-in">
          <div v-if="status === 'sent'" key="sent" class="sent">
            <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="m15 27 7.5 7.5L37.5 19" /></svg>
            <p class="display sent-h">{{ t(`Thanks${sentTo ? `, ${sentTo}` : ''}.`, `Merci${sentTo ? ` ${sentTo}` : ''}.`) }}</p>
            <p class="sent-p">{{ t('Your message is on its way. I’ll answer by email.', 'Votre message est parti. Je réponds par email.') }}</p>
            <button class="pill" type="button" @click="again">{{ t('Write another', 'En écrire un autre') }}</button>
          </div>

          <form v-else key="form" class="form" novalidate @submit.prevent="send">
            <header class="f-head">
              <p class="f-title">{{ t('Send a message', 'Envoyer un message') }}</p>
              <p class="chrome f-note">{{ t('* required', '* requis') }}</p>
            </header>

            <fieldset class="topics">
              <legend class="chrome lab">{{ t('It’s about', 'C’est pour') }}</legend>
              <label v-for="x in topics" :key="x.id" class="topic">
                <input v-model="form.topic" type="radio" name="topic" :value="x.id">
                <span>{{ x.label }}</span>
              </label>
            </fieldset>

            <div class="row">
              <label class="fld" :class="{ bad: errors.from_name }">
                <span class="chrome lab">{{ t('Name', 'Nom') }} *</span>
                <input v-model="form.from_name" name="name" autocomplete="name" :placeholder="t('Jane Martin', 'Jeanne Martin')" :aria-invalid="errors.from_name" @input="errors.from_name = false">
              </label>
              <label class="fld" :class="{ bad: errors.reply_to }">
                <span class="chrome lab">{{ errors.reply_to ? t('An email I can answer *', 'Un email où répondre *') : t('Email *', 'Email *') }}</span>
                <input v-model="form.reply_to" name="email" type="email" autocomplete="email" inputmode="email" placeholder="jane@company.com" :aria-invalid="errors.reply_to" @input="errors.reply_to = false">
              </label>
            </div>
            <div class="row">
              <label class="fld">
                <span class="chrome lab">{{ t('Company', 'Entreprise') }} <i>{{ t('optional', 'facultatif') }}</i></span>
                <input v-model="form.company" name="company" autocomplete="organization">
              </label>
              <label class="fld">
                <span class="chrome lab">{{ t('Website', 'Site web') }} <i>{{ t('optional', 'facultatif') }}</i></span>
                <input v-model="form.website" name="website" type="url" inputmode="url" autocomplete="url" placeholder="https://">
              </label>
            </div>
            <label class="fld grow" :class="{ bad: errors.message }">
              <span class="chrome lab">{{ t('Message *', 'Message *') }}<span class="count">{{ form.message.length }}</span></span>
              <textarea v-model="form.message" name="message" :placeholder="t('What you have in mind, and when.', 'Ce que vous avez en tête, et pour quand.')" :aria-invalid="errors.message" data-lenis-prevent @input="errors.message = false" />
            </label>

            <p v-if="status === 'error'" class="chrome err" role="alert">{{ t(`It didn’t go through. Write to ${EMAIL}.`, `L’envoi a échoué. Écrivez à ${EMAIL}.`) }}</p>
            <button class="pill accent send" type="submit" :disabled="status === 'sending'">
              <span v-if="status === 'sending'" class="spin" aria-hidden="true" />
              {{ status === 'sending' ? t('Sending', 'Envoi') : t('Send the message', 'Envoyer le message') }}<Arrow v-if="status !== 'sending'" />
            </button>
          </form>
        </Transition>
      </Win>

      <!-- Calendar -->
      <Win class="c-cal" :order="2">
        <div ref="calWin" class="cal">
          <div class="cal-head">
            <svg class="cal-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="SOCIAL.cal" /></svg>
            <p class="cal-t">{{ t('Book a 30-minute call', 'Réserver un appel de 30 min') }}</p>
            <a class="chrome cal-out" :href="`https://cal.com/${CAL_LINK}`" target="_blank" rel="noopener">cal.com<Arrow out /></a>
          </div>
          <div class="cal-body">
            <iframe v-if="calSrc" :src="calSrc" :class="{ ready: calReady }" :title="t('Booking calendar', 'Calendrier de réservation')" loading="lazy" @load="calReady = true" />
            <div class="cal-wait chrome" :class="{ gone: calReady }" aria-hidden="true"><span class="dot" />{{ t('Loading the calendar', 'Chargement du calendrier') }}</div>
          </div>
        </div>
      </Win>

      <!-- Here & now -->
      <Win field="rings" class="c-now" :order="3">
        <div class="now-in">
          <p class="chrome lab">{{ t('In Bordeaux', 'À Bordeaux') }}</p>
          <ClientOnly><p class="accent clock">{{ parisTime(presence.now) }}</p></ClientOnly>
          <p class="chrome status">{{ parisStatus(presence.now, lang) }}</p>
          <ul class="open">
            <li><span class="pip" />{{ t('Internships 2027 & 2028', 'Stages 2027 et 2028') }}</li>
            <li><span class="pip" />{{ t('Freelance: taking projects', 'Freelance : projets bienvenus') }}</li>
          </ul>
        </div>
      </Win>
    </section>
  </div>
</template>

<style scoped>
.screen {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: var(--gap); height: calc(100dvh - var(--gap-out) * 2); min-height: 720px;
}
.c-hello { grid-column: 1 / 8; grid-row: 1 / 4; }
.c-cal { grid-column: 1 / 5; grid-row: 4 / 7; }
.c-now { grid-column: 5 / 8; grid-row: 4 / 7; }
.c-form { grid-column: 8 / 13; grid-row: 1 / 7; }

/* Hello */
.c-hello-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: start; gap: 16px; padding: clamp(24px, 3vw, 44px); }
.eyebrow { color: var(--fg-2); margin-bottom: auto; }
.c-h { font-size: clamp(3rem, 6.4vw, 7rem); color: var(--key); }
.c-lede { max-width: 40ch; font-size: clamp(17px, 1.3vw, 20px); line-height: 1.4; color: var(--fg); text-wrap: pretty; }
.c-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
.copy { display: inline-grid; grid-template-columns: auto auto; }
.copy-t { grid-area: 1 / 1; justify-self: start; transition: opacity .25s, translate .35s var(--ease-out); }
.copy-t.gone { opacity: 0; translate: 0 -8px; }
.copy svg { grid-area: 1 / 2; width: 17px; height: 17px; }

/* Form */
.form { height: 100%; display: flex; flex-direction: column; gap: 16px; padding: clamp(20px, 2.2vw, 32px); }
.f-head { display: flex; align-items: baseline; justify-content: space-between; }
.f-title { font-weight: 800; font-size: clamp(22px, 1.8vw, 28px); letter-spacing: -.025em; color: var(--key); }
.f-note { color: var(--fg-2); }
.lab { display: flex; align-items: baseline; gap: 6px; color: var(--fg-2); transition: color .2s; }
.lab i { font-style: normal; font-weight: 500; color: rgb(242 240 236 / .38); }
.count { margin-left: auto; font-variant-numeric: tabular-nums; color: rgb(242 240 236 / .38); }
.topics { border: 0; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.topics legend { padding: 0; margin-bottom: 9px; }
.topic { position: relative; }
.topic input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.topic span {
  display: inline-flex; align-items: center; height: 38px; padding: 0 16px; border-radius: 999px;
  font-weight: 700; font-size: 14px; color: var(--fg-2); background: var(--raised);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .06); transition: color .2s, background-color .25s, box-shadow .25s, scale .16s var(--ease-out);
}
.topic:hover span { color: var(--fg); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16); }
.topic input:checked + span { color: #111; background: var(--key); box-shadow: none; }
.topic input:focus-visible + span { outline: 2px solid var(--key); outline-offset: 3px; }
.topic:active span { scale: .96; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.fld { display: grid; gap: 8px; min-width: 0; }
.fld.grow { flex: 1; grid-template-rows: auto 1fr; min-height: 0; }
.fld:focus-within .lab { color: var(--key); }
.fld.bad .lab { color: #ff8a80; }
input:not([type='radio']), textarea {
  width: 100%; border: 0; border-radius: 12px; padding: 13px 15px; resize: none;
  background: var(--raised); color: var(--fg); font: 500 15.5px/1.45 var(--sans);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .06); transition: box-shadow .2s, background-color .2s;
}
::placeholder { color: rgb(242 240 236 / .28); }
textarea { height: 100%; min-height: 110px; }
input:not([type='radio']):hover, textarea:hover { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16); }
input:not([type='radio']):focus, textarea:focus { outline: none; background: #232327; box-shadow: inset 0 0 0 1.5px var(--key), 0 0 0 4px color-mix(in oklab, var(--key) 16%, transparent); }
.fld.bad input, .fld.bad textarea { box-shadow: inset 0 0 0 1.5px #ff8a80; animation: nudge .35s var(--ease-out); }
@keyframes nudge { 30% { translate: -4px 0; } 60% { translate: 3px 0; } }
.err { color: #ff8a80; }
.send { width: 100%; justify-content: center; height: 54px; font-size: 16px; }
.send:disabled { cursor: progress; }
.spin { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgb(0 0 0 / .25); border-top-color: #111; animation: spin .7s linear infinite; }
@keyframes spin { to { rotate: 360deg; } }

.sent { height: 100%; display: flex; flex-direction: column; justify-content: center; align-items: start; gap: 14px; padding: clamp(24px, 3vw, 44px); }
.tick { width: 52px; height: 52px; fill: none; stroke: var(--key); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.tick circle { stroke-dasharray: 151; stroke-dashoffset: 151; animation: draw .7s var(--ease-out) forwards; }
.tick path { stroke-dasharray: 34; stroke-dashoffset: 34; animation: draw .45s var(--ease-out) .45s forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
.sent-h { font-size: clamp(2.4rem, 3.6vw, 3.6rem); color: var(--key); }
.sent-p { color: var(--fg-2); max-width: 30ch; margin-bottom: 8px; }
.swap-enter-active, .swap-leave-active { transition: opacity .35s, translate .45s var(--ease-out); }
.swap-enter-from { opacity: 0; translate: 0 16px; }
.swap-leave-to { opacity: 0; translate: 0 -10px; }

/* Calendar */
.cal { height: 100%; display: flex; flex-direction: column; }
.cal-head { display: flex; align-items: center; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--hair); }
.cal-mark { width: 18px; height: 18px; color: var(--key); flex: none; }
.cal-t { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cal-out { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; color: var(--fg-2); text-decoration: none; transition: color .2s; }
.cal-out:hover { color: var(--fg); }
.cal-out svg { width: 14px; height: 14px; transition: translate .35s var(--ease-out); }
.cal-out:hover svg { translate: 2px -2px; }
.cal-body { position: relative; flex: 1; min-height: 0; }
.cal-body iframe { display: block; width: 100%; height: 100%; border: 0; color-scheme: dark; opacity: 0; transition: opacity .6s var(--ease-out); }
.cal-body iframe.ready { opacity: 1; }
.cal-wait { position: absolute; inset: 0; display: grid; place-content: center; grid-auto-flow: column; align-items: center; gap: 10px; color: var(--fg-2); transition: opacity .4s; pointer-events: none; }
.cal-wait.gone { opacity: 0; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--key); animation: pulse 1.1s var(--ease-io) infinite alternate; }
@keyframes pulse { from { scale: .6; opacity: .4; } to { scale: 1.2; opacity: 1; } }

/* Here & now */
.now-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; padding: clamp(20px, 2vw, 28px); }
.now-in > .lab { margin-bottom: auto; }
.clock { font-size: clamp(56px, 5.6vw, 88px); line-height: 1; color: var(--fg); }
.status { color: var(--fg-2); }
.open { list-style: none; margin: 16px 0 0; padding: 14px 0 0; border-top: 1px solid var(--hair); display: grid; gap: 8px; font-weight: 600; font-size: 14.5px; }
.open li { display: flex; align-items: center; gap: 10px; }
.pip { width: 7px; height: 7px; border-radius: 50%; background: #6ee7a8; box-shadow: 0 0 0 0 rgb(110 231 168 / .5); animation: live 2s var(--ease-out) infinite; }
@keyframes live { 70%, 100% { box-shadow: 0 0 0 7px rgb(110 231 168 / 0); } }

@media (max-width: 1023px) {
  .screen { height: auto; min-height: 0; grid-template-rows: none; }
  .c-hello { grid-column: 1 / -1; grid-row: auto; height: 60vh; }
  .c-form { grid-column: 1 / -1; grid-row: auto; height: 720px; }
  .c-cal { grid-column: 1 / 8; grid-row: auto; height: 600px; }
  .c-now { grid-column: 8 / -1; grid-row: auto; height: 600px; }
}
@media (max-width: 767px) {
  .row { grid-template-columns: 1fr; }
  .c-form { height: 860px; }
  .c-cal, .c-now { grid-column: 1 / -1; }
  .c-now { height: 300px; }
}
</style>
