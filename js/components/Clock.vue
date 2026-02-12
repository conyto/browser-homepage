const { defineComponent, ref, computed, onMounted, onUnmounted } = Vue;

const ClockComponent = defineComponent({
  name: 'ClockComponent',
  template: `
    <div class="clock-wrapper">
      <div class="analog-clock" v-show="showAnalog">
        <div class="analog-clock-face">
          <div class="clock-marks">
            <div v-for="i in 12" 
                 :key="i" 
                 class="clock-mark"
                 :class="{ 'main-mark': i % 3 === 0 }"
                 :style="{ transform: 'rotate(' + (i - 1) * 30 + 'deg)' }">
            </div>
          </div>
          <div class="clock-center"></div>
          <div class="clock-hand hour-hand" :style="{ transform: 'rotate(' + hourDeg + 'deg)' }"></div>
          <div class="clock-hand minute-hand" :style="{ transform: 'rotate(' + minuteDeg + 'deg)' }"></div>
          <div class="clock-hand second-hand" :style="{ transform: 'rotate(' + secondDeg + 'deg)' }"></div>
        </div>
      </div>

      <div class="digital-clock" v-show="showDigital">
        <div class="time">{{ timeStr }}</div>
        <div class="date">{{ dateStr }}</div>
      </div>

      <div class="companion-time" v-if="showCompanion">
        <span class="companion-icon">🕐</span>
        <span class="companion-text">已陪伴 {{ companionText }}</span>
      </div>
    </div>
  `,
  setup(props, { emit }) {
    const timeStr = ref('');
    const dateStr = ref('');
    const hourDeg = ref(0);
    const minuteDeg = ref(0);
    const secondDeg = ref(0);

    const showDigital = computed(() => {
      return props.clockStyle === 'digital' || props.clockStyle === 'both';
    });

    const showAnalog = computed(() => {
      return props.clockStyle === 'analog' || props.clockStyle === 'both';
    });

    const showCompanion = computed(() => props.showCompanionTime);

    const companionText = computed(() => {
      if (!props.firstUseTime) return '0 分钟';
      
      const now = Date.now();
      const diff = now - props.firstUseTime;

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        return \`\${days} 天 \${hours} 小时 \${minutes} 分钟\`;
      } else if (hours > 0) {
        return \`\${hours} 小时 \${minutes} 分钟\`;
      } else {
        return \`\${minutes} 分钟\`;
      }
    });

    function updateTime() {
      const now = new Date();
      
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      timeStr.value = \`\${hours}:\${minutes}\`;

      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const day = now.getDate();
      const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      const weekday = weekdays[now.getDay()];

      dateStr.value = \`\${year}年\${month}月\${day}日 \${weekday}\`;

      const hours12 = now.getHours() % 12;
      const mins = now.getMinutes();
      const secs = now.getSeconds();

      hourDeg.value = (hours12 * 30) + (mins * 0.5);
      minuteDeg.value = (mins * 6) + (secs * 0.1);
      secondDeg.value = secs * 6;
    }

    let timer;
    let companionTimer;

    onMounted(() => {
      updateTime();
      timer = setInterval(updateTime, 1000);
      companionTimer = setInterval(updateTime, 60000);
    });

    onUnmounted(() => {
      if (timer) clearInterval(timer);
      if (companionTimer) clearInterval(companionTimer);
    });

    return {
      timeStr,
      dateStr,
      hourDeg,
      minuteDeg,
      secondDeg,
      showDigital,
      showAnalog,
      showCompanion,
      companionText
    };
  }
});

window.ClockComponent = ClockComponent;