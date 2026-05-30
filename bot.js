/**
 * ============================================================
 *  BOT DE RECORDATORIOS - WhatsApp (Proyecto de aprendizaje)
 * ============================================================
 *
 *  CÓMO FUNCIONA:
 *  1. El bot abre una sesión de WhatsApp Web en tu máquina.
 *  2. Te muestra un código QR en la terminal → lo escaneas.
 *  3. A partir de ahí, el bot corre en segundo plano y envía
 *     recordatorios automáticos a TU PROPIO número.
 *
 *  INSTALACIÓN:
 *    npm install
 *
 *  EJECUCIÓN:
 *    npm start
 * ============================================================
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cron = require('node-cron');

// ─── CONFIGURACIÓN ────────────────────────────────────────────
// Pon aquí tu número: código de país + número (sin +, sin guiones)
// Ejemplo El Salvador: 50370000000@c.us
const MI_NUMERO = '00000000000@c.us';

// Nombre para personalizar los mensajes
const MI_NOMBRE = 'User';

// ─── RECORDATORIOS CONFIGURABLES ─────────────────────────────
// Cada recordatorio tiene:
//   - nombre:  para identificarlo en la consola
//   - cron:    expresión de horario (ver explicación abajo)
//   - mensaje: texto que recibirás en WhatsApp
//
// FORMATO CRON:  "minuto hora día-mes mes día-semana"
//   Ejemplos:
//   "0 8 * * *"      → todos los días a las 8:00 AM
//   "0 8 * * 1-5"    → lunes a viernes a las 8:00 AM
//   "*/30 * * * *"   → cada 30 minutos
//   "0 9,13,18 * * *"→ a las 9 AM, 1 PM y 6 PM

const RECORDATORIOS = [
  {
    nombre: 'Buenos días',
    cron: '0 7 * * 1-5',  // Lunes a viernes a las 7:00 AM
    mensaje: `☀️ *¡Buenos días, ${MI_NOMBRE}!*\n\nHoy es un gran día para aprender algo nuevo. Recuerda revisar tus tareas pendientes. ¡Tú puedes! 💪`
  },
  {
    nombre: 'Tomar agua',
    cron: '0 */2 * * *',  // Cada 2 horas
    mensaje: `💧 *Recordatorio: ¡Toma agua!*\n\nLlevas 2 horas frente a la pantalla. Tómate un momento para hidratarte y descansar la vista. 👀`
  },
  {
    nombre: 'Descanso de estudio',
    cron: '0 10,15,20 * * *',  // A las 10 AM, 3 PM y 8 PM
    mensaje: `📚 *Pausa activa - Técnica Pomodoro*\n\nEs buen momento para:\n• Estirarte un poco\n• Revisar tus apuntes\n• Hacer una pregunta de lo que estudiaste\n\n¡El descanso también es aprendizaje! 🧠`
  },
  {
    nombre: 'Resumen nocturno',
    cron: '0 21 * * *',  // Todos los días a las 9 PM
    mensaje: `🌙 *Resumen del día*\n\nAntes de dormir, tómate 5 minutos:\n\n✅ ¿Qué aprendiste hoy?\n📝 ¿Qué tienes pendiente para mañana?\n💤 Recuerda descansar bien.\n\n¡Que descanses, ${MI_NOMBRE}!`
  }
];

// ─── UTILIDADES ───────────────────────────────────────────────

/**
 * Pausa la ejecución por X milisegundos.
 * Úsala entre mensajes para no enviarlos todos de golpe.
 * Ejemplo: await esperar(2000)  → pausa 2 segundos
 */
const esperar = (ms) => new Promise(res => setTimeout(res, ms));

/**
 * Obtiene la hora actual formateada en español.
 */
const horaActual = () => {
  return new Date().toLocaleTimeString('es-SV', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/El_Salvador'
  });
};

// ─── CLIENTE DE WHATSAPP ──────────────────────────────────────

const cliente = new Client({
  // LocalAuth guarda la sesión en tu disco duro.
  // La próxima vez que inicies el bot, NO tendrás que escanear el QR.
  authStrategy: new LocalAuth({
    dataPath: './sesion'
  }),

  puppeteer: {
    // headless: true → el navegador corre "invisible" (sin ventana)
    // Cambia a false si quieres ver el navegador abrirse (útil para depurar)
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage'
    ]
  }
});

// ─── EVENTOS DEL CLIENTE ──────────────────────────────────────

/**
 * EVENTO: qr
 * Se dispara cuando WhatsApp pide autenticación.
 * Muestra el código QR en la terminal para que lo escanees.
 */
cliente.on('qr', (qr) => {
  console.log('\n📱 Escanea este código QR con tu WhatsApp:');
  console.log('   (WhatsApp → Dispositivos vinculados → Vincular dispositivo)\n');
  qrcode.generate(qr, { small: true });
});

/**
 * EVENTO: loading_screen
 * Muestra el progreso mientras WhatsApp Web carga.
 */
cliente.on('loading_screen', (percent, mensaje) => {
  console.log(`⏳ Cargando WhatsApp Web... ${percent}%`);
});

/**
 * EVENTO: authenticated
 * Se dispara cuando el QR fue escaneado correctamente.
 */
cliente.on('authenticated', () => {
  console.log('✅ Autenticación exitosa. Guardando sesión...');
});

/**
 * EVENTO: ready
 * El bot está listo y conectado. Aquí programamos los recordatorios.
 */
cliente.on('ready', async () => {
  console.log('\n🤖 ¡Bot de recordatorios ACTIVO!');
  console.log('━'.repeat(50));
  console.log(`📋 Recordatorios programados: ${RECORDATORIOS.length}`);
  RECORDATORIOS.forEach(r => {
    console.log(`   • ${r.nombre} [${r.cron}]`);
  });
  console.log('━'.repeat(50));
  console.log('💡 Presiona Ctrl+C para detener el bot.\n');

  // Enviamos un mensaje de confirmación a nuestro número
  try {
    await esperar(2000); // Esperamos 2 segundos antes del primer mensaje
    await cliente.sendMessage(
      MI_NUMERO,
      `🤖 *Bot de recordatorios iniciado*\n\n` +
      `✅ Conectado correctamente\n` +
      `⏰ Hora de inicio: ${horaActual()}\n\n` +
      `Tienes *${RECORDATORIOS.length} recordatorios* activos:\n` +
      RECORDATORIOS.map(r => `• ${r.nombre}`).join('\n')
    );
    console.log('📨 Mensaje de bienvenida enviado.');
  } catch (error) {
    console.error('⚠️  No se pudo enviar el mensaje inicial:', error.message);
    console.log('   Verifica que MI_NUMERO esté configurado correctamente.');
  }

  // ── PROGRAMAR LOS RECORDATORIOS ────────────────────────────
  RECORDATORIOS.forEach((recordatorio) => {
    cron.schedule(recordatorio.cron, async () => {
      try {
        console.log(`\n📨 Enviando: "${recordatorio.nombre}" [${horaActual()}]`);
        await cliente.sendMessage(MI_NUMERO, recordatorio.mensaje);
        console.log('   ✅ Enviado correctamente.');
      } catch (error) {
        console.error(`   ❌ Error al enviar "${recordatorio.nombre}":`, error.message);
      }
    }, {
      // Zona horaria de El Salvador (ajusta si estás en otro país)
      timezone: 'America/El_Salvador'
    });
  });
});

/**
 * EVENTO: message
 * Se dispara cuando el bot RECIBE un mensaje.
 * Útil para responder comandos manuales.
 */
cliente.on('message', async (msg) => {
  // Solo respondemos a mensajes de nuestro propio número (seguridad)
  const esMiMensaje = msg.from === MI_NUMERO || msg.from.includes(MI_NUMERO.split('@')[0]);

  if (!esMiMensaje) return;

  const texto = msg.body.toLowerCase().trim();

  // Comando: !estado → ver si el bot sigue corriendo
  if (texto === '!estado') {
    await msg.reply(
      `🤖 *Estado del bot*\n\n` +
      `✅ En línea\n` +
      `⏰ Hora actual: ${horaActual()}\n` +
      `📋 Recordatorios activos: ${RECORDATORIOS.length}`
    );
  }

  // Comando: !recordatorios → listar todos los recordatorios
  if (texto === '!recordatorios') {
    const lista = RECORDATORIOS
      .map((r, i) => `${i + 1}. *${r.nombre}*\n   Horario: \`${r.cron}\``)
      .join('\n\n');

    await msg.reply(`📋 *Tus recordatorios activos:*\n\n${lista}`);
  }

  // Comando: !ayuda → mostrar comandos disponibles
  if (texto === '!ayuda') {
    await msg.reply(
      `🤖 *Comandos disponibles:*\n\n` +
      `• \`!estado\` → Ver si el bot está activo\n` +
      `• \`!recordatorios\` → Listar todos los recordatorios\n` +
      `• \`!ayuda\` → Mostrar esta pantalla`
    );
  }
});

/**
 * EVENTO: auth_failure
 * Sesión expirada o inválida. Borramos la carpeta "sesion/" y reiniciamos.
 */
cliente.on('auth_failure', (msg) => {
  console.error('\n❌ Fallo de autenticación:', msg);
  console.log('💡 Solución: Borra la carpeta "sesion/" y vuelve a ejecutar el bot.\n');
  process.exit(1);
});

/**
 * EVENTO: disconnected
 * El bot se desconectó (cerraste WhatsApp en tu teléfono, etc.)
 */
cliente.on('disconnected', (razon) => {
  console.warn('\n⚠️  Bot desconectado. Razón:', razon);
  console.log('🔄 Reinicia el bot para reconectarte.\n');
  process.exit(0);
});

// ─── INICIALIZAR ──────────────────────────────────────────────
console.log('🚀 Iniciando bot de recordatorios...');
console.log('   (Esto puede tardar unos segundos)\n');
cliente.initialize();