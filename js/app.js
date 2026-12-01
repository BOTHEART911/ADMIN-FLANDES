/* ============================================================
   ADMIN-FLANDES · APP
   Ecosistema Flandes · Fase 10 · entregas 10.1, 10.2 y 10.3

   La app del desarrollador. La misma cara de las otras apps: franja
   con cielo, tu foto, los accesos por bloques y abajo el resumen de
   lo que pide atención (se toca y abre la vista ya filtrada).

   Vistas de la 10.1:
     · CONFIGURACIÓN (configuracion.js): todo CONFIG ordenado por sección,
       festivos, calendario de cuentas, supervisores, grupos, carpetas,
       plantillas, mensajes y avisos, mantenimiento.
     · USUARIOS Y ROLES (usuarios.js): las cinco apps de funcionarios y
       ADMIN; crear, editar, estado, contraseña, desbloqueo, bienvenida
       y, por REVISOR, a quién revisa y si decide.
     · BITÁCORA (bitacora.js): todo cambio hecho desde aquí, con PDF y Excel.
     · SOPORTE (tarjeta y menú del perfil).

   Vista de la 10.4:
     · SOPORTES (soportes.js): todas las solicitudes de las siete apps;
       responder, cargar a nombre de alguien, estrellas y reabiertos, PDF
       por bloques y Excel. Rehacer los documentos de una cuenta va en la
       ficha del contratista (contratos-admin.js) y queda aquí como soporte.

   Vistas de la 10.6:
     · COMUNICADOS (comunicados.js): publicar a las apps que se escojan,
       ver y retirar los de todas las oficinas.
     · MI BOT (mibot.js): el bot de WhatsApp (estado, QR, reiniciar, lista
       negra, silenciar los avisos, prueba y últimos envíos).
     · TABLERO y RENDIMIENTO (tablero.js): el ecosistema de un vistazo y los
       tiempos de cada paso de una cuenta por supervisión, área y persona.

   Vista de la 10.3:
     · RECORDATORIOS (recordatorios.js): los dos scripts viejos
       (RECORDATORIO_CUENTAS y NOTIFICACION_FINAL) ya dentro del CORE,
       con horas, textos, cuentas prioritarias, vista previa y reloj.

   Vistas de la 10.2 (contratistas):
     · CONTRATISTAS, ficha, AGREGAR, ADICIÓN, CESIÓN, SUSPENSIÓN y EDITAR:
       las MISMAS de CONTRATACION (contratistas.js y gestion.js son archivos
       compartidos); el CORE las atiende con rutas de ADMIN que van a las
       mismas funciones y suman la bitácora.
     · CARGA MASIVA (masiva.js, compartido con CONTRATACION).
     · Lo propio de ADMIN (contratos-admin.js): canal de notificación,
       cuentas con cambio de estado en silencio, historial, NOVEDADES y
       TODOS LOS DATOS de la fila.

   UN SOLO LLAMADO por pantalla o acción:
     · Entrar: el login trae el arranque ('inicio') en el mismo viaje y ahí
       viene TODO: configuración, usuarios, supervisores, festivos, avisos y
       las últimas 400 filas de la bitácora. Ninguna vista vuelve a pedirlo.
     · Cada botón: una llamada, y la respuesta trae lo que hay que repintar.
     · La versión publicada de cada app se lee en segundo plano de su propio
       version.js (no pasa por el CORE).

   Reglas de siempre
     · Todo dato de la hoja pasa por K.esc antes de entrar al HTML.
     · La app no conoce ninguna URL: todo sale de marca.js y de CONFIG.
     · Qué ve cada quien lo decide el CORE (hoy ADMIN es solo el DEV).
   ============================================================ */
(function () {
  'use strict';

  var K = window.KIT;
  var M = window.MARCA || {};
  var app = K.id('app');

  var YO = null;          /* quién entró */
  var ARRANQUE = null;    /* lo que trajo 'inicio' */
  var VERSIONES = {};     /* APP -> versión publicada (de su version.js) */

  var MODULOS = ['CONFIG', 'USUARIOS', 'BITACORA', 'RECORDATORIOS', 'SOPORTES', 'COMUNICADOS', 'MIBOT', 'TABLERO', 'TUTORIALES', 'ASISTENTE_ADMIN', 'INFORME'];

  /* Las siete apps con la imagen que las representa en ALCALDIA-MEDIOS */
  var APPS = [
    { app: 'CONTRATISTA', t: 'Contratista', img: 'img/contratista.webp' },
    { app: 'CONTRATACION', t: 'Contratación', img: 'img/contratacion.webp' },
    { app: 'SUPERVISION', t: 'Supervisión', img: 'img/supervision.webp' },
    { app: 'CONTABILIDAD', t: 'Contabilidad', img: 'img/contabilidad.webp' },
    { app: 'TESORERIA', t: 'Tesorería', img: 'img/tesoreria.webp' },
    { app: 'COMUNICACIONES', t: 'Comunicaciones', img: 'img/prensa.webp' },
    { app: 'ADMIN', t: 'Admin', propio: 'img/icono-192.png' }
  ];

  /* ══════════════ el arranque, en UNA sola llamada ══════════════ */

  function leer(accion, datos, veces) {
    return K.pedir(accion, datos || {}, { ms: 60000 })['catch'](function (e) {
      var red = e && (e.codigo === 'RESPUESTA_NO_JSON' || e.codigo === 'SIN_RED' || e.codigo === 'TIEMPO' || e.codigo === 'SERVIDOR' || e.codigo === 'RED_LENTA');
      if (red && (veces || 0) < 1) return leer(accion, datos, (veces || 0) + 1);
      throw e;
    });
  }

  /* 07/10 · EL INICIO LIGERO. Medido (FC_MEDICION 01-07/10): el 'inicio' de ADMIN
     costaba 3,7 s de servidor (p90 5,7 s) y 234 KB, y el login que lo trae 5,1 s:
     viajaban la bitácora (113 KB), CONFIG cruda (75 KB) y las plantillas para
     pintar botones y seis cifras. Ahora el login trae lo mínimo (las cifras ya
     contadas, 11 KB, 0,2–0,8 s); lo de CONFIGURACIÓN y USUARIOS llega de fondo
     ('inicio' con soloDatos, 94 KB) y la bitácora la pide su vista.
     Con un CORE viejo, 'inicio' devuelve todo y nada de esto hace falta. */
  var DATOS_CAMPOS = ['cfg', 'festivos', 'supervisores', 'secretarias', 'usuarios', 'roles', 'rolesMultiples', 'apps', 'avisos'];
  /* el recuerdo guarda solo lo ligero: los datos de las vistas se piden frescos en cada apertura */
  function soloLigero(d) {
    if (!d) return d;
    var o = {}, k;
    /* 24/10 · la base del asistente no va al recuerdo: ya queda en el teléfono con su sello */
    for (k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k !== 'asistente' && (!d.ligero || (DATOS_CAMPOS.indexOf(k) < 0 && k !== 'bitacora'))) o[k] = d[k];
    return o;
  }
  /** 24/10 · el sello de la base del asistente que ya tiene el teléfono (la base viaja solo si cambió) */
  function selloAsistente() { return (K.piezas.asistente && K.piezas.asistente.selloGuardado && K.piezas.asistente.selloGuardado()) || ''; }
  function datosInicio() { return { ligero: true, selloAsistente: selloAsistente() }; }
  function tieneDatos() { return !!(ARRANQUE && ARRANQUE.usuarios && ARRANQUE.cfg); }
  function fundirDatos(d) {
    if (!ARRANQUE || !d) return;
    DATOS_CAMPOS.forEach(function (k) { if (d[k] !== undefined) ARRANQUE[k] = d[k]; });
    if (!d.ligero && d.bitacora && !ARRANQUE.bitacora) { ARRANQUE.bitacora = d.bitacora; ARRANQUE.bitacoraTotal = d.bitacoraTotal; }
  }
  /* urgente: la pide una vista que la necesita YA (hereda la de fondo si ya iba) */
  function traerDatos(urgente) {
    if (tieneDatos()) return Promise.resolve(ARRANQUE);
    var op = urgente ? { ms: 60000 } : { ms: 60000, fondo: true };
    return K.pedir('inicio', { soloDatos: true }, op).then(function (d) { fundirDatos(d); return ARRANQUE; });
  }
  function conDatos(fn) {
    if (tieneDatos()) return fn();
    var marca = location.hash;
    var quitar = K.piezas.esqueletos ? K.piezas.esqueletos.poner(app, { forma: 'ficha', cuantos: 2, espera: 'Cargando' }) : function () {};
    traerDatos(true).then(function () {
      quitar();
      if (location.hash === marca) fn();
    }, function (e) {
      quitar();
      if (location.hash === marca && !(e && e.codigo === 'CANCELADA')) app.appendChild(errorCaja(e, enrutar));
    });
  }
  /* la bitácora la trae su vista: las últimas 200 (< 100 KB); "Traer toda" sigue igual */
  function traerBitacora(fresca) {
    if (!fresca && ARRANQUE && ARRANQUE.bitacora) return Promise.resolve(ARRANQUE);
    return leer('bitacora', { ultimas: 200 }).then(function (r) {
      if (!ARRANQUE) return ARRANQUE;
      ARRANQUE.bitacora = r.lista || [];
      ARRANQUE.bitacoraTotal = r.total !== undefined ? r.total : ARRANQUE.bitacora.length;
      return ARRANQUE;
    });
  }

  function recibir(d) {
    var antes = ARRANQUE;
    ARRANQUE = d;
    /* el inicio ligero no trae los datos de las vistas: se quedan los que ya había */
    if (d && d.ligero && antes) {
      DATOS_CAMPOS.forEach(function (k) { if (d[k] === undefined && antes[k] !== undefined) d[k] = antes[k]; });
      if (antes.bitacora && !d.bitacora) { d.bitacora = antes.bitacora; d.bitacoraTotal = (d.resumen && d.resumen.bitacoraTotal) || antes.bitacoraTotal; }
    }
    YO = d.yo || YO;
    if (d.personas && K.piezas.personas) K.piezas.personas.cargar(d.personas);
    /* 24/10 · ASISTENTE: la base viaja SOLO si cambió su sello y queda en el teléfono */
    if (d.asistente && d.asistente.temas && K.piezas.asistente) K.piezas.asistente.base(d.asistente.temas, d.asistente.sello);
    if (d.push && K.piezas.avisos && K.piezas.avisos.configurar) K.piezas.avisos.configurar(d.push);
    if (d.config && K.piezas.guia) K.piezas.guia.configurar(d.config);   /* guías rápidas: el id del PDF de cada app llega en la configuración pública */
    if (d.config && K.piezas.creditos && K.piezas.creditos.configurar) K.piezas.creditos.configurar(d.config);
  }

  /* 10.2 · lo que comparten las vistas de contratistas (las de CONTRATACION) */
  function contextoContratos() {
    return { app: app, puede: puede, irA: irA, errorCaja: errorCaja, enrutar: enrutar,
             bitacora: function (f) { if (C) C.bitacora(f); } };
  }

  /* el login trae el arranque (pre.arranque) en el mismo viaje */
  function arranque(conEsqueleto, pre) {
    var yaVino = pre && pre.arranque ? pre.arranque : null;
    /* 25/09 · al abrir con la sesión ya iniciada: se pinta YA con el último
       arranque guardado y el viaje al CORE se hace por detrás */
    var recordado = (!yaVino && conEsqueleto && K.recuerdo) ? K.recuerdo.leer() : null;
    var quitar = (!yaVino && !recordado && conEsqueleto && K.piezas.esqueletos && app)
      ? K.piezas.esqueletos.poner(app, { forma: 'ficha', cuantos: 1, sitio: 'reemplaza', espera: 'Cargando Admin Flandes' })
      : function () {};

    return (yaVino ? Promise.resolve(yaVino) : recordado ? Promise.resolve(recordado) : leer('inicio', datosInicio())).then(function (d) {
      recibir(d);
      if (K.recuerdo) { if (recordado) setTimeout(refrescarArranque, 30); else K.recuerdo.guardar(soloLigero(d)); }
      quitar();
      return d;
    }, function (e) {
      quitar();
      throw e;
    });
  }
  /* 25/09 · el 'inicio' de verdad, por detrás: se aplica, se guarda y, si la
     persona sigue en el inicio, se vuelve a pintar con lo nuevo. */
  function refrescarArranque() {
    leer('inicio', datosInicio()).then(function (d) {
      return arranque(false, { arranque: d, refresco: true });
    }).then(function () {
      var v = String(location.hash || '').replace(/^#\/?/, '').split('/')[0] || 'inicio';
      if (v === 'inicio') enrutar();
    }, function (e) {
      var m = String((e && e.message) || '');
      if (/SESION|SIN_SESION/.test((e && e.codigo) || '') || (/sesi[oó]n/i.test(m) && /(venci|no valida|no válida|inicia)/i.test(m))) {
        try { K.piezas.sesion.salir(true); } catch (x) {}
      }
    });
  }


  K.listo(function () {
    registrarSW();
    if (K.piezas.instalar) K.piezas.instalar.vigilar();
    if (K.piezas.version) K.piezas.version.vigilar();

    var puerta = K.piezas.bienvenida
      ? K.piezas.bienvenida.abrir({
          titulo: 'Admin Flandes',
          sub: M.MUNICIPIO || 'Alcaldía de Flandes',
          imagen: M.APP_ICON || 'img/icono-512.png'
        })
      : Promise.resolve('saltada');

    puerta.then(function () {
      K.piezas.sesion.entrar({
        titulo: 'ADMIN FLANDES',
        sub: 'Ingresa con tu documento y contraseña',
        imagen: M.APP_ICON || 'img/icono-512.png',
        arranqueEnLogin: true,
        /* 07/10 · el login trae el inicio LIGERO (con un CORE viejo, el de siempre) */
        datosArranque: datosInicio,   /* 24/10 · con el sello del asistente */
        comprobar: function (login) { return arranque(true, login).then(function (d) { return d.yo; }); },
        alEntrar: arrancar
      });
      /* 24/10 · el asistente también en la entrada (olvidé mi contraseña,
         cómo instalo la app), sin datos de estado */
      if (K.piezas.asistente && window.ADMIN_ASISTENTE && !K.token()) {
        K.piezas.asistente.enEntrada(window.ADMIN_ASISTENTE.entrada);
      }
    });
  });

  function registrarSW() {
    if (!('serviceWorker' in navigator)) return;
    /* 25/09 · updateViaCache 'none': sw.js toma su número de version.js y,
       sin esto, el navegador revisaba version.js en su caché de 10 minutos
       y no se enteraba de la publicación: el service worker nuevo no se
       instalaba y la app seguía con el armazón viejo. */
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })['catch'](function () {});
  }

  /* Lo que las vistas comparten. Las escrituras devuelven lo nuevo y aquí
     se funde en ARRANQUE: así el inicio y las demás vistas quedan al día
     sin volver a pedir 'inicio'. */
  var C = null;
  function contexto() {
    return {
      app: app, puede: puede, irA: irA, errorCaja: errorCaja, leer: leer,
      esDev: function () { return K.norm((YO && YO.rol) || '') === 'DEV'; },
      yo: function () { return YO || {}; },
      datos: function () { return ARRANQUE || {}; },
      config: function () { return (ARRANQUE && ARRANQUE.config) || {}; },
      apps: function () { return APPS; },
      versiones: function () { return VERSIONES; },
      /* una o varias filas nuevas de bitácora, arriba */
      bitacora: function (filas) {
        if (!ARRANQUE) return;
        [].concat(filas || []).filter(Boolean).reverse().forEach(function (f) {
          if (ARRANQUE.bitacora) ARRANQUE.bitacora.unshift(f);
          ARRANQUE.bitacoraTotal = (ARRANQUE.bitacoraTotal || 0) + 1;
          if (ARRANQUE.resumen) { ARRANQUE.resumen.cambiosHoy = (ARRANQUE.resumen.cambiosHoy || 0) + 1; ARRANQUE.resumen.bitacoraTotal = (ARRANQUE.resumen.bitacoraTotal || 0) + 1; }
        });
      },
      /* una llave de CONFIG que cambió */
      llave: function (item) {
        if (!ARRANQUE || !item) return;
        var l = ARRANQUE.cfg || [];
        for (var i = 0; i < l.length; i++) if (l[i].llave === item.llave) { l[i] = item; return; }
        l.push(item);
      },
      /* un usuario que cambió (o uno nuevo) */
      usuario: function (u) {
        if (!ARRANQUE || !u) return;
        var l = ARRANQUE.usuarios || [];
        for (var i = 0; i < l.length; i++) if (l[i].fila === u.fila) { l[i] = u; return; }
        l.push(u);
      },
      usuarios: function (lista) { if (ARRANQUE && lista) ARRANQUE.usuarios = lista; },
      supervisores: function (s) { if (ARRANQUE && s) ARRANQUE.supervisores = s; },
      festivos: function (f) { if (ARRANQUE && f) ARRANQUE.festivos = f; },
      /* 10.4 · las cifras de soporte del inicio */
      soporte: function (r) { if (ARRANQUE && r) ARRANQUE.soporte = r; },
      aviso: function (tipo, plantilla, canales) {
        if (!ARRANQUE || !ARRANQUE.avisos) return;
        ARRANQUE.avisos.plantillas[tipo] = plantilla; ARRANQUE.avisos.canales[tipo] = canales;
      },
      /* 07/10 · Refrescar: cada vista trae SOLO lo suyo, en un viaje.
         'inicio' → las cifras (ligero) · 'bitacora' → sus filas · sin nada → lo de CONFIGURACIÓN y USUARIOS */
      recargar: function (que) {
        if (que === 'inicio') return leer('inicio', datosInicio()).then(function (d) { if (K.recuerdo) K.recuerdo.guardar(soloLigero(d)); recibir(d); return d; });
        if (que === 'bitacora') return traerBitacora(true);
        return leer('inicio', { soloDatos: true }).then(function (d) { fundirDatos(d); return ARRANQUE; });
      },
      traerBitacora: traerBitacora,
      miFoto: miFoto, abrirFoto: abrirFoto
    };
  }

  function arrancar(yo) {
    YO = yo || {};
    if (K.piezas.asistente) K.piezas.asistente.salirEntrada();   /* 24/10 */
    montarBanner();

    if (K.piezas.avisos) {
      K.piezas.avisos.autoActivar();
      K.piezas.avisos.alLlegar(function (a) {
        K.aviso(a.titulo ? (a.titulo + ': ' + a.cuerpo) : a.cuerpo, 'info', 6000);
      });
    }

    C = contexto();
    if (window.AYUDA) {
      window.AYUDA.configurar(function () {
        return { yo: YO, arranque: ARRANQUE, vista: vistaActual(), versiones: VERSIONES };
      });
    }
    MODULOS.forEach(function (m) { if (window[m]) window[m].configurar(C); });
    ['CONTRATISTAS', 'GESTION', 'MASIVA', 'CONTRATOS_ADMIN'].forEach(function (m) { if (window[m]) window[m].configurar(contextoContratos()); });
    /* 10.5 · cuentas atrasadas de todo el ecosistema (mismo js/atrasos.js de SUPERVISIÓN) */
    if (window.ATRASOS) window.ATRASOS.configurar({
      modo: 'ADMIN', app: app, irA: irA, errorCaja: errorCaja, puede: puede,
      traer: function (fresco) {
        return leer('atrasos', { fresco: fresco !== false }).then(function (d) {
          /* la cifra del inicio sigue a la vista sin otro viaje */
          if (ARRANQUE) ARRANQUE.atrasos = { total: (d.lista || []).length, fecha: d.fecha, calculado: d.calculado };
          return d;
        });
      }
    });
    /* 15/10 · AGENDA DE REVISIÓN de todo el ecosistema (mismo js/agenda.js de SUPERVISIÓN y CONTRATACIÓN) */
    if (window.AGENDA) window.AGENDA.configurar({ modo: 'ADMIN', app: app, errorCaja: errorCaja });
    if (window.CALIDAD) window.CALIDAD.configurar({ app: app, errorCaja: errorCaja, nombreApp: 'Administración' });   /* 10/11 */
    /* 10.4 · la ficha del contratista avisa a SOPORTES y al inicio cuando rehace documentos */
    if (window.CONTRATOS_ADMIN && window.CONTRATOS_ADMIN.alSoporte) window.CONTRATOS_ADMIN.alSoporte(function (r) {
      if (r && r.resumen) C.soporte(r.resumen);
      if (r && r.soporte && window.SOPORTES) window.SOPORTES.recibir(r.soporte);
    });

    K.cuando('kit:foto', function (r) {
      YO.imagen = r.url || '';
      K.piezas.banner.perfil({ foto: r.foto || '' });
      var cara = document.querySelector('.saludo .kit-perfil-cara');
      if (cara && K.piezas.perfil) cara.parentNode.replaceChild(caraPerfil(), cara);
    });

    /* 28/09 · sin foto de perfil: se le pide UNA vez con el modal de la foto
       ("Ahora no" la pospone 7 días). Espera a que no haya otro modal abierto. */
    if (K.piezas.perfil && K.piezas.perfil.invitar) {
      setTimeout(function () { K.piezas.perfil.invitar({ nombre: YO.nombre || '', foto: YO.imagen || '' }); }, 2500);
    }

    window.addEventListener('hashchange', enrutar);
    enrutar();
    leerVersiones();
    /* 07/10 · lo de CONFIGURACIÓN y USUARIOS, de fondo, detrás de lo que pinta la vista */
    traerDatos(false)['catch'](function () {});
  }

  /* La versión publicada de cada app, de su version.js (sin caché, sin CORE). */
  function leerVersiones() {
    var urls = (ARRANQUE && ARRANQUE.config && ARRANQUE.config.APPS_URLS) || {};
    APPS.forEach(function (a) {
      var base = urls[a.app];
      if (!base) return;
      fetch(String(base).replace(/\/?$/, '/') + 'version.js?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) {
          var m = /APP_VERSION\s*=\s*["']([^"']+)["']/.exec(t || '');
          VERSIONES[a.app] = m ? m[1] : 'sin publicar';
          K.disparar('admin:versiones', VERSIONES);
        })['catch'](function () { VERSIONES[a.app] = 'sin respuesta'; K.disparar('admin:versiones', VERSIONES); });
    });
  }

  /* ══════════════ permisos ══════════════ */
  function puede(vista) {
    var r = K.norm((YO && YO.rol) || '');
    if (r === 'DEV') return true;
    var v = (YO && YO.vistas) || [];
    for (var i = 0; i < v.length; i++) if (K.norm(v[i]) === K.norm(vista)) return true;
    return false;
  }

  function miFoto(ancho) {
    return K.miniDrive ? K.miniDrive(YO.imagen || '', ancho || 200) : (YO.imagen || '');
  }

  function abrirFoto() {
    if (!K.piezas.perfil) return;
    K.piezas.perfil.abrir({ nombre: YO.nombre || '', foto: miFoto(512) });
  }

  function caraPerfil() {
    return K.piezas.perfil.cara(YO.nombre || '', miFoto(200), {
      tam: 66, fotoActual: function () { return miFoto(512); }
    });
  }

  function soporte() { if (K.piezas.soporte) K.piezas.soporte.abrir({ vista: vistaActual() }); }

  function montarBanner() {
    var menu = [{ texto: 'Foto de perfil', al: abrirFoto }];
    menu.push({ texto: 'Actualizar contraseña', al: function () { K.piezas.sesion.cambiarClave(); } });
    menu.push({ texto: 'Instalar la app', al: function () { K.piezas.instalar.abrir(); } });
    if (puede('bitacora')) menu.push({ texto: 'Mis registros (descargar lo que hice)', al: function () {
      if (window.BITACORA && window.BITACORA.soloDe) window.BITACORA.soloDe(YO && YO.documento);
      irA('bitacora');
    } });
    if (K.piezas.guia) menu.push(K.piezas.guia.opcion('ADMIN'));
    /* 10/10 · ADMIN no se pide soporte a sí mismo (Oss): sin opción Soporte */
    menu.push({ texto: 'Cerrar sesión', al: salir, peligro: true });
    K.piezas.banner.montar({
      titulo: 'Admin Flandes',
      nombre: YO.nombre || '',
      rol: rolLegible(YO.rol),
      foto: miFoto(200),
      menu: menu
    });
    if (K.piezas.cielo) K.piezas.cielo.soloFondo(document.querySelector('.kit-banner'));
  }

  function rolLegible(r) {
    var n = K.norm(r || '');
    if (n === 'DEV') return 'DEV · Desarrollo';
    if (n === 'ADMIN') return 'Administrador del ecosistema';
    return r || 'Admin';
  }

  function salir() {
    if (K.piezas.avisos) K.piezas.avisos.olvidar();
    if (K.piezas.insights) K.piezas.insights.quitar();
    if (K.piezas.asistente) K.piezas.asistente.olvidar();   /* 24/10 · la conversación no pasa a otra sesión */
    MODULOS.forEach(function (m) { if (window[m] && window[m].olvidar) window[m].olvidar(); });
    if (window.CONTRATISTAS && window.CONTRATISTAS.olvidar) window.CONTRATISTAS.olvidar();
    if (window.ATRASOS) window.ATRASOS.olvidar();
    if (window.AGENDA) window.AGENDA.olvidar();
    ARRANQUE = null;
    K.piezas.sesion.salir();
    location.hash = '';
  }

  /* ══════════════ vistas ══════════════ */

  var VISTAS = {
    inicio: vistaInicio,
    /* 07/10 · estas tres usan datos que ya no viajan con el inicio: si aún no llegan, esqueleto y se esperan */
    configuracion: function (sub) { conDatos(function () { window.CONFIG.vista(sub); }); },
    usuarios: function (sub) { conDatos(function () { window.USUARIOS.vista(sub); }); },
    bitacora: function () {
      if (ARRANQUE && ARRANQUE.bitacora) return window.BITACORA.vista();
      var marca = location.hash;
      var quitar = K.piezas.esqueletos ? K.piezas.esqueletos.poner(app, { forma: 'ficha', cuantos: 2, espera: 'Trayendo la bitácora' }) : function () {};
      traerBitacora(false).then(function () { quitar(); if (location.hash === marca) window.BITACORA.vista(); },
        function (e) { quitar(); if (location.hash === marca && !(e && e.codigo === 'CANCELADA')) app.appendChild(errorCaja(e, enrutar)); });
    },
    /* 10.3 · recordatorios y notificación final (antes scripts sueltos) */
    recordatorios: function () { window.RECORDATORIOS.vista(); },
    /* 10.4 · soporte profesional */
    soportes: function (sub) { window.SOPORTES.vista(sub); },
    /* 10.5 · cuentas atrasadas */
    atrasos: function () { window.ATRASOS.vista(); },
    agenda: function () { window.AGENDA.vista(); },   /* 15/10 */
    calidad: function () { window.CALIDAD.vista(); },   /* 10/11 · calidad del primer filtro */
    /* 10.6 · comunicados, mi bot y tableros */
    comunicados: function () { window.COMUNICADOS.vista(); },
    mibot: function () { window.MIBOT.vista(); },
    tablero: function () { window.TABLERO.tablero(); },
    rendimiento: function () { window.TABLERO.rendimiento(); },
    /* ajuste 4 · los tutoriales en video de CONTRATISTA */
    tutoriales: function () { window.TUTORIALES.vista(); },
    /* 24/10 · el asistente de ayuda de las apps (solo DEV) */
    asistente: function () { window.ASISTENTE_ADMIN.vista(); },
    /* 10.2 · contratistas (las vistas de CONTRATACION) */
    contratistas: function (sub) { window.CONTRATISTAS.lista(sub); },
    contratista: function (sub) { window.CONTRATISTAS.detalle(sub); },
    informe: function (sub) { window.INFORME.vista(sub); },   /* 27/10 · informe del contratista */
    agregar: function () { window.GESTION.agregar(); },
    adicion: function (sub) { window.GESTION.adicion(sub); },
    cesion: function (sub) { window.GESTION.cesion(sub); },
    suspension: function (sub) { window.GESTION.suspension(sub); },
    terminacion: function (sub) { window.GESTION.terminacion(sub); },   /* 01/12 */
    editar: function (sub) { window.GESTION.editar(sub); },
    masiva: function () { window.MASIVA.vista(); },
    /* 10.2 · lo propio de ADMIN */
    novedad: function (sub) { window.CONTRATOS_ADMIN.novedad(sub); },
    datos: function (sub) { window.CONTRATOS_ADMIN.datos(sub); }
  };

  var titulos = {
    inicio: 'Admin Flandes',
    configuracion: 'CONFIGURACIÓN',
    usuarios: 'USUARIOS Y ROLES',
    bitacora: 'BITÁCORA',
    recordatorios: 'RECORDATORIOS',
    soportes: 'SOPORTES',
    atrasos: 'CUENTAS ATRASADAS',
    agenda: 'AGENDA DE REVISIÓN',
    calidad: 'CALIDAD DEL PRIMER FILTRO',
    comunicados: 'COMUNICADOS',
    mibot: 'MI BOT',
    tablero: 'TABLERO DEL ECOSISTEMA',
    rendimiento: 'TABLERO DE RENDIMIENTO',
    tutoriales: 'TUTORIALES EN VIDEO',
    asistente: 'ASISTENTE DE AYUDA',
    contratistas: 'CONTRATISTAS',
    contratista: 'DETALLES DEL CONTRATISTA',
    informe: 'INFORME DEL CONTRATISTA',
    agregar: 'AGREGAR CONTRATISTA',
    adicion: 'ADICIÓN',
    cesion: 'CESIÓN',
    suspension: 'SUSPENSIÓN',
    terminacion: 'TERMINACIÓN ANTICIPADA',
    editar: 'EDITAR CONTRATO',
    masiva: 'CARGA MASIVA',
    novedad: 'NOVEDADES',
    datos: 'TODOS LOS DATOS'
  };

  var PERMISO = { configuracion: 'configuracion', usuarios: 'usuarios', bitacora: 'bitacora', recordatorios: 'configuracion', soportes: 'soportes', atrasos: 'configuracion', agenda: 'configuracion', calidad: 'calidadSupervision',
    comunicados: 'comunicados', mibot: 'miBot', tablero: 'dashboard', rendimiento: 'dashboard', tutoriales: 'tutoriales',
    asistente: 'asistenteDev',   /* 24/10 · ningún rol tiene esta vista: solo DEV entra */
    contratistas: 'contratistas', contratista: 'contratistas', informe: 'contratistas', agregar: 'agregarContratista', masiva: 'agregarContratista',
    adicion: 'adicion', cesion: 'cesion', suspension: 'suspension', terminacion: 'adicion', editar: 'editarContratista',
    novedad: 'contratistas', datos: 'contratistas' };

  function irA(v) { location.hash = '#/' + v; }

  function vistaActual() {
    var v = String(location.hash || '').replace(/^#\/?/, '').split('/')[0] || 'inicio';
    return titulos[v] || v;
  }

  function enrutar() {
    var partes = String(location.hash || '').replace(/^#\/?/, '').split('/');
    var v = partes[0] || 'inicio';
    if (!VISTAS[v]) v = 'inicio';
    if (v !== 'inicio' && !puede(PERMISO[v] || v)) v = 'inicio';

    K.piezas.banner.vista(titulos[v]);
    var resto = partes.slice(1).join('/');
    /* la ficha vuelve a la lista; lo que sale de una ficha vuelve a esa ficha */
    var FICHA_DE = { adicion: 1, cesion: 1, suspension: 1, terminacion: 1, editar: 1, novedad: 1, datos: 1, informe: 1 };
    K.piezas.banner.atras(v === 'inicio' ? null : function () {
      if (FICHA_DE[v]) irA('contratista/' + partes[1]);
      else if (v === 'contratista' || v === 'agregar' || v === 'masiva') irA('contratistas');
      else irA('inicio');
    });
    /* las vistas de 10.1 reciben el resto ya decodificado, como antes */
    if (!window.CONTRATISTAS || !{ contratistas: 1, contratista: 1, agregar: 1, adicion: 1, cesion: 1, suspension: 1, terminacion: 1, editar: 1, masiva: 1, novedad: 1, datos: 1 }[v]) resto = decodeURIComponent(resto);

    app.innerHTML = '';
    if (window.AYUDA) window.AYUDA.montar(v);
    window.scrollTo(0, 0);
    VISTAS[v](resto);
  }

  /* ---------- inicio ---------- */

  /* 18/11/2026 · NUEVO INICIO (igual que CONTRATISTA, DESIGN.md del kit).
     Títulos en frase normal, un ícono propio del kit por acción y la
     tarea principal del rol arriba, grande, con su conteo. No cambia
     permisos, conteos ni viajes: solo cómo se ve. */
  var ICONO_INI = {
    'REVISAR CUENTAS': 'lapiz', 'PLAN DE PAGOS': 'moneda', 'INFORMES FIRMADOS': 'archivo', 'REPORTE': 'pdf',
    'MIS REGISTROS': 'descargar', 'AGENDA DE REVISIÓN': 'calendario', 'MI CALIDAD COMO PRIMER FILTRO': 'estrella',
    'CALIDAD DEL PRIMER FILTRO': 'estrella', 'CONTRATISTAS': 'persona', 'DESCARGAR INFORME': 'documento',
    'REQUERIMIENTOS': 'enviar', 'SOLICITUD A COMUNICACIONES': 'camara', 'COMUNICADOS': 'megafono',
    'DRIVE DE HACIENDA': 'nube', 'IR A SECOP II': 'globo', 'DIRECTORIO INSTITUCIONAL': 'ubicacion', 'DIRECTORIO': 'ubicacion',
    'MI FIRMA Y MI FOTO': 'imagen', 'AGREGAR CONTRATISTA': 'mas', 'CARGA MASIVA': 'hoja', 'SOLICITUDES': 'comentario',
    'ÓRDENES DE PAGO': 'moneda', 'CONFIGURACIÓN': 'herramienta', 'EGRESOS PENDIENTES': 'reloj', 'EGRESOS EMITIDOS': 'check',
    'CUENTAS PAGADAS': 'moneda', 'NUEVA SOLICITUD': 'mas', 'REPARTIR': 'intercambiar', 'SOLICITANTES EXTERNOS': 'persona',
    'SOPORTE': 'salvavidas', 'SOPORTES': 'salvavidas', 'ASISTENTE DE AYUDA': 'robot', 'BITÁCORA · MIS REGISTROS': 'archivo',
    'CUENTAS ATRASADAS': 'vencido', 'MANTENIMIENTO': 'candado', 'MENSAJES Y AVISOS': 'sobre', 'MI BOT': 'whatsapp',
    'RECORDATORIOS': 'campana', 'TABLERO DE RENDIMIENTO': 'velocimetro', 'TABLERO DEL ECOSISTEMA': 'grafica',
    'TUTORIALES EN VIDEO': 'play', 'USUARIOS Y ROLES': 'llave'
  };
  var PALABRA_INI = { secop: 'SECOP', ii: 'II', pdf: 'PDF', dian: 'DIAN', sia: 'SIA', drive: 'Drive', hacienda: 'Hacienda', whatsapp: 'WhatsApp' };
  /* "IR A SECOP II" → "Ir a SECOP II" */
  function frase(t) {
    return String(t || '').toLowerCase().split(/(\s+)/).map(function (w, i) {
      if (PALABRA_INI[w]) return PALABRA_INI[w];
      return i ? w : w.charAt(0).toUpperCase() + w.slice(1);
    }).join('');
  }
  /* "OSCAR MAURICIO" → "Oscar Mauricio" */
  function capNombre(n) {
    var chicas = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1 };
    return String(n || '').toLowerCase().split(/(\s+)/).map(function (w, i) {
      return (i && chicas[w]) ? w : w.charAt(0).toUpperCase() + w.slice(1);
    }).join('');
  }
  /* la tarea principal del rol sale de su bloque y va arriba, grande */
  function iniPrincipal(caja, el) {
    if (!el) return;
    var bloqueViejo = el.closest('.bloque');
    el.classList.add('acceso--principal');
    var s = K.nodo('<section class="ini2-hero" aria-label="Tu trabajo de hoy"></section>');
    s.appendChild(el);
    var saludo = caja.querySelector('.saludo');
    var ref = saludo ? saludo.nextSibling : caja.firstChild;
    while (ref && ref.nodeType === 1 && ref.classList.contains('rv-aviso')) ref = ref.nextSibling;
    caja.insertBefore(s, ref || null);
    /* 18/11 · el cielo de la portada (aurora y globos) en la tarjeta principal */
    if (K.piezas.cielo) K.piezas.cielo.poner(s, { burbujas: 4 });
    if (bloqueViejo && !bloqueViejo.querySelector('.acceso')) bloqueViejo.hidden = true;
  }

  function vistaInicio() {
    var caja = K.nodo('<div class="kit-ancho vista ini2"></div>');
    var saludo = K.nodo(
      '<section class="saludo">' +
      '  <div class="saludo__txt">' +
      '    <p class="saludo__hola">' + K.esc(saludoDelDia()) + ',</p>' +
      '    <h2 class="saludo__nombre">' + K.esc(capNombre(nombreCorto(YO.nombre))) + '</h2>' +
      '    <p class="saludo__doc">' + K.esc(rolLegible(YO.rol)) + ' · ' + K.esc(fechaHumana(new Date())) + '</p>' +
      '  </div>' +
      '</section>'
    );
    if (K.piezas.perfil && K.piezas.personas) saludo.appendChild(caraPerfil());
    caja.appendChild(saludo);

    function bloque(titulo, tarjetas) {
      var s = K.nodo('<section class="bloque" aria-label="' + K.esc(titulo) + '">' +
        '<h3 class="bloque__t">' + K.esc(frase(titulo)) + '</h3></section>');
      var r = K.nodo('<div class="kit-rejilla kit-rejilla--auto accesos"></div>');
      tarjetas.forEach(function (t) { r.appendChild(t); });
      s.appendChild(r);
      caja.appendChild(s);
      return s;
    }

    var d = ARRANQUE || {};
    var acc = {};
    var tE = [];
    if (puede('configuracion')) tE.push(acc.config = accesoIcono('CONFIGURACIÓN', 'Festivos, calendario de cuentas, catálogos, supervisores, grupos, carpetas, plantillas y claves', 'herramienta',
      function () { irA('configuracion'); }));
    if (puede('usuarios')) tE.push(acc.usuarios = accesoIcono('USUARIOS Y ROLES', 'Quién entra a cada app y con qué rol; contraseñas, desbloqueos y bienvenida', 'persona',
      function () { irA('usuarios'); }));
    if (puede('configuracion')) tE.push(acc.recordatorios = accesoIcono('RECORDATORIOS', 'Recordatorios de cuentas a supervisores y Contratación, y la notificación final del contrato', 'reloj',
      function () { irA('recordatorios'); }));
    if (puede('soportes')) tE.push(acc.soportes = acceso('SOPORTES', 'Las solicitudes de las siete apps: responder, cargar a nombre de alguien, estrellas y reabiertos', 'img/chat.webp',
      function () { irA('soportes'); }));
    if (puede('bitacora')) tE.push(acc.bitacora = acceso('BITÁCORA · MIS REGISTROS', 'Cada cambio hecho desde aquí: quién, cuándo, antes y después. Escoge la persona y descárgalo en PDF o Excel', 'img/pdf.webp',
      function () { irA('bitacora'); }));
    if (tE.length) bloque('ECOSISTEMA', tE);

    /* 10.6 · tableros, comunicados y el bot */
    var tT = [];
    if (puede('dashboard')) {
      tT.push(accesoIcono('TABLERO DEL ECOSISTEMA', 'Contratos, cuentas por estado, lo girado, usuarios, soportes y la salud del servidor', 'grafica',
        function () { irA('tablero'); }));
      tT.push(accesoIcono('TABLERO DE RENDIMIENTO', 'Cuánto se demora cada paso de una cuenta: por supervisión, por área y por persona', 'velocimetro',
        function () { irA('rendimiento'); }));
    }
    if (puede('comunicados')) tT.push(acc.comunicados = acceso('COMUNICADOS', 'Publica a las apps que escojas, con documentos y aviso a sus teléfonos', 'img/chat.webp',
      function () { irA('comunicados'); }));
    /* ajuste 4 · el interruptor y los videos de TUTORIALES DE USO del contratista */
    if (puede('tutoriales')) tT.push(acc.tutoriales = accesoIcono('TUTORIALES EN VIDEO', 'Los videos de YouTube del contratista: orden, imagen del Short, palabras del asistente y comentarios', 'play',
      function () { irA('tutoriales'); }));
    /* 24/10 · ASISTENTE DE AYUDA: lo que responde el robot de las apps (solo DEV) */
    if (K.norm((YO && YO.rol) || '') === 'DEV') tT.push(acc.asistente = accesoIcono('ASISTENTE DE AYUDA', 'Lo que responde el robot de las apps: temas, preguntas por enseñar y probar una frase', 'robot',
      function () { irA('asistente'); }));
    if (puede('miBot')) tT.push(acc.bot = acceso('MI BOT', 'El bot de WhatsApp: estado, QR, reiniciar, lista negra, silenciar los avisos y últimos envíos', 'img/whatsapp.webp',
      function () { irA('mibot'); }));
    if (tT.length) bloque('TABLEROS Y AVISOS', tT);

    /* 10.2 · contratistas: las mismas vistas de CONTRATACION + lo de ADMIN */
    var tC = [];
    if (puede('contratistas')) tC.push(acceso('CONTRATISTAS', 'Cualquier contrato: todos sus datos, novedades, cesión, cuentas en silencio y canal de avisos', 'img/contratista.webp',
      function () { irA('contratistas'); }));
    if (puede('agregarContratista')) {
      tC.push(acceso('AGREGAR CONTRATISTA', 'Registra un contrato: primero se valida el documento, después lo demás', 'img/datos_de_procesos.webp',
        function () { irA('agregar'); }));
      tC.push(accesoIcono('CARGA MASIVA', 'Varios contratos de una vez con la plantilla de Excel: se revisan antes de registrar', 'hoja',
        function () { irA('masiva'); }));
    }
    /* 10.5 · quién no presentó la cuenta a tiempo, el aviso push y el plazo */
    if (puede('configuracion')) tC.push(acc.atrasos = accesoIcono('CUENTAS ATRASADAS', 'Quién no presentó la cuenta al supervisor a tiempo, el aviso push y el plazo en días hábiles', 'vencido',
      function () { irA('atrasos'); }));
    /* 15/10 · qué días llega cuánto trabajo y de quiénes */
    if (puede('configuracion')) tC.push(accesoIcono('AGENDA DE REVISIÓN', 'Qué días llegan las cuentas y de quiénes, por supervisión y secretaría', 'calendario',
      function () { irA('agenda'); }));
    /* 10/11 · calidad del primer filtro: ranking de supervisores e informe (igual que en CONTRATACIÓN) */
    if (puede('calidadSupervision')) tC.push(accesoIcono('CALIDAD DEL PRIMER FILTRO', 'Qué tan completas llegan a Contratación las cuentas que aprueba cada supervisor: ranking e informe', 'grafica',
      function () { irA('calidad'); }));
    if (tC.length) bloque('CONTRATISTAS', tC);

    var tA = [];
    if (puede('configuracion')) {
      tA.push(acc.avisos = accesoIcono('MENSAJES Y AVISOS', 'Los textos de WhatsApp, correo y push de todas las apps, y por qué canal sale cada uno', 'campana',
        function () { irA('configuracion/mensajes'); }));
      tA.push(acc.mant = accesoIcono('MANTENIMIENTO', 'Cierra una app o todas con un mensaje, mira la versión publicada de cada una', 'candado',
        function () { irA('configuracion/mantenimiento'); }));
    }
    /* 10/10 · sin SOLICITAR SOPORTE en ADMIN: los soportes se atienden en SOPORTES */
    if (tA.length) bloque('ATAJOS', tA);

    var sRes = K.nodo('<section class="bloque" aria-label="Resumen"><h3 class="bloque__t">Lo que pide atención</h3></section>');
    var destino = K.nodo('<section class="resumen"></section>');
    sRes.appendChild(destino);
    caja.appendChild(sRes);

    var sApps = K.nodo('<section class="bloque" aria-label="Apps del ecosistema"><h3 class="bloque__t">Apps del ecosistema</h3></section>');
    var zApps = K.nodo('<div class="ad-apps"></div>');
    sApps.appendChild(zApps);
    caja.appendChild(sApps);

    iniPrincipal(caja, acc.soportes);
    app.appendChild(caja);
    K.piezas.creditos.montar(caja);

    pintarResumen(destino, acc);
    pintarApps(zApps);
    var alVer = function () { if (document.body.contains(zApps)) pintarApps(zApps); };
    document.addEventListener('admin:versiones', alVer);
  }

  function cifrasDe(d) {
    /* 07/10 · con el inicio ligero las cifras de usuarios, supervisores, festivos,
       bitácora y guías vienen contadas por el CORE; con los datos ya en la app se
       cuentan aquí (así un cambio guardado se ve sin volver a pedir nada) */
    var R = (!d.usuarios && d.resumen) ? d.resumen : null;
    var us = d.usuarios || [];
    var act = us.filter(function (u) { return u.estado === 'ACTIVO'; });
    var hoy = hoyTexto();
    var sup = d.supervisores || { lista: [], huerfanos: [] };
    var mant = d.mantenimiento || {};
    var c = {
      activos: act.length,
      bloqueados: us.filter(function (u) { return u.bloqueado; }).length,
      sinCelular: act.filter(function (u) { return !u.telefono; }).length,
      sinCorreo: act.filter(function (u) { return !u.correo; }).length,
      claveDoc: act.filter(function (u) { return u.claveEsDocumento; }).length,
      cambiosHoy: (d.bitacora || []).filter(function (b) { return String(b.fecha).indexOf(hoy) === 0; }).length,
      festivosAlDia: !!(d.festivos && d.festivos.alDia),
      supSinGrupo: sup.lista.filter(function (s) { return !s.grupo; }).length,
      huerfanos: (sup.huerfanos || []).length,
      mantenimiento: mant.activo === true ? ((mant.apps || []).length ? mant.apps.join(', ') : 'TODAS') : '',
      /* 10.4 · soporte */
      sopAbiertos: d.soporte ? (d.soporte.pendientes || 0) + (d.soporte.enProceso || 0) + (d.soporte.reabiertos || 0) : 0,
      sopReabiertos: d.soporte ? d.soporte.reabiertos || 0 : 0,
      sopPendientes: d.soporte ? d.soporte.pendientes || 0 : 0,
      /* 10.5 · solo si el CORE ya lo tenía calculado hoy (no frena el arranque) */
      atrasados: d.atrasos ? d.atrasos.total || 0 : 0,
      sinGuia: (d.cfg || []).filter(function (it) { return /^GUIA_/.test(it.llave) && !String(it.valor || '').trim(); }).length
    };
    if (R) ['activos', 'bloqueados', 'sinCelular', 'sinCorreo', 'claveDoc', 'cambiosHoy', 'festivosAlDia', 'supSinGrupo', 'huerfanos', 'sinGuia'].forEach(function (k) { if (R[k] !== undefined) c[k] = R[k]; });
    else if (!d.bitacora && d.resumen) c.cambiosHoy = d.resumen.cambiosHoy || 0;
    return c;
  }

  function hoyTexto() {
    var d = new Date();
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }

  function pintarResumen(destino, acc) {
    destino.innerHTML = '';
    var n = cifrasDe(ARRANQUE || {});
    burbuja(acc.usuarios, n.bloqueados, 'bloqueados', 'Nadie bloqueado ahora');
    burbuja(acc.mant, n.mantenimiento ? 1 : 0, 'en mantenimiento', 'Todas las apps abiertas');
    burbuja(acc.soportes, n.sopAbiertos, 'soportes por atender', '');
    burbuja(acc.atrasos, n.atrasados, 'contratistas atrasados', '');
    var caja = K.nodo('<div class="kit-tarjeta resumen__caja ct-resumen"></div>');
    var ref = K.nodo('<button type="button" class="kit-btn kit-btn--plano ct-recargar ct-recargar--mini" aria-label="Refrescar las cifras">' +
      K.icono('recargar', 16) + '<span>Refrescar</span></button>');
    ref.addEventListener('click', function () {
      ref.disabled = true; ref.classList.add('kit-ocupado');
      C.recargar('inicio').then(function () {
        pintarResumen(destino, acc);
        K.aviso('Al día.', 'ok', 2000);
      }, function (e) { K.aviso((e && e.message) || 'No se pudo refrescar.', 'malo', 5000); ref.disabled = false; ref.classList.remove('kit-ocupado'); });
    });
    caja.appendChild(ref);
    var cifras = K.nodo('<div class="ct-cifras sp-cifras"></div>');
    [
      [n.activos, 'Usuarios activos', 'usuarios'],
      [n.bloqueados, 'Bloqueados ahora', 'usuarios/BLOQUEADOS'],
      [n.sinCelular, 'Sin celular', 'usuarios/SIN_CELULAR'],
      [n.claveDoc, 'Contraseña = documento', 'usuarios/CLAVE_DOC'],
      [n.sopAbiertos, 'Soportes por atender', 'soportes'],
      [n.cambiosHoy, 'Cambios hoy', 'bitacora']
    ].forEach(function (c) {
      var b = K.nodo('<button type="button" class="ct-cifra"><b>' + K.numero(c[0] || 0) + '</b><span>' + K.esc(c[1]) + '</span></button>');
      b.addEventListener('click', function () { K.vibrar(6); irA(c[2]); });
      cifras.appendChild(b);
    });
    caja.appendChild(cifras);

    var alertas = [];
    if (n.mantenimiento) alertas.push(['malo', 'candado', 'Mantenimiento ACTIVO en: ' + n.mantenimiento, 'configuracion/mantenimiento']);
    if (!n.festivosAlDia) alertas.push(['aviso', 'reloj', 'Los festivos de la hoja no coinciden con los calculados: revísalos', 'configuracion/calendario']);
    if (n.supSinGrupo) alertas.push(['aviso', 'whatsapp', n.supSinGrupo + (n.supSinGrupo === 1 ? ' supervisor sin grupo de WhatsApp' : ' supervisores sin grupo de WhatsApp'), 'configuracion/supervisores']);
    if (n.huerfanos) alertas.push(['info', 'whatsapp', n.huerfanos + (n.huerfanos === 1 ? ' grupo de un supervisor que ya no está en la lista' : ' grupos de supervisores que ya no están en la lista'), 'configuracion/supervisores']);
    if (n.sopReabiertos) alertas.push(['malo', 'salvavidas', n.sopReabiertos + (n.sopReabiertos === 1 ? ' soporte REABIERTO: lo calificaron mal' : ' soportes REABIERTOS: los calificaron mal'), 'soportes']);
    if (n.atrasados) alertas.push(['aviso', 'vencido', n.atrasados + (n.atrasados === 1 ? ' contratista con la cuenta atrasada' : ' contratistas con la cuenta atrasada'), 'atrasos']);
    if (n.sopPendientes) alertas.push(['aviso', 'salvavidas', n.sopPendientes + (n.sopPendientes === 1 ? ' soporte pendiente sin responder' : ' soportes pendientes sin responder'), 'soportes']);
    if (n.sinCelular) alertas.push(['aviso', 'telefono', n.sinCelular + (n.sinCelular === 1 ? ' usuario activo sin celular: no recibe ni recupera la contraseña' : ' usuarios activos sin celular: no reciben ni recuperan la contraseña'), 'usuarios/SIN_CELULAR']);
    /* guías rápidas: una app sin PDF deja su "Descargar guía rápida" sin nada que bajar */
    var sinGuia = n.sinGuia;
    if (sinGuia) alertas.push(['info', 'pdf', sinGuia + (sinGuia === 1 ? ' guía rápida sin PDF publicado' : ' guías rápidas sin PDF publicado'), 'configuracion/guias']);
    if (n.sinCorreo) alertas.push(['info', 'sobre', n.sinCorreo + (n.sinCorreo === 1 ? ' usuario activo sin correo (no recibe avisos por correo)' : ' usuarios activos sin correo (no reciben avisos por correo)'), 'usuarios/SIN_CORREO']);
    var t = K.nodo('<div class="ad-alertas"></div>');
    if (!alertas.length) t.appendChild(K.nodo('<p class="ct-resumen__t sp-total">' + K.icono('check', 15) + ' Todo en orden: nada pide atención.</p>'));
    alertas.forEach(function (a) {
      var b = K.nodo('<button type="button" class="ad-alerta ad-alerta--' + a[0] + '">' + K.icono(a[1], 16) + '<span>' + K.esc(a[2]) + '</span>' + K.icono('adelante', 14) + '</button>');
      b.addEventListener('click', function () { irA(a[3]); });
      t.appendChild(b);
    });
    caja.appendChild(t);
    destino.appendChild(caja);
  }

  function pintarApps(z) {
    z.innerHTML = '';
    var urls = (ARRANQUE && ARRANQUE.config && ARRANQUE.config.APPS_URLS) || {};
    var mant = (ARRANQUE && ARRANQUE.mantenimiento) || {};
    APPS.forEach(function (a) {
      var cerrada = mant.activo === true && a.app !== 'ADMIN' && (!(mant.apps || []).length || (mant.apps || []).indexOf(a.app) >= 0);
      var v = VERSIONES[a.app];
      var src = a.propio || K.medio(a.img);
      var t = K.nodo('<a class="kit-tarjeta ad-app' + (cerrada ? ' ad-app--cerrada' : '') + '" target="_blank" rel="noopener">' +
        '<img class="ad-app__img" alt="" loading="lazy">' +
        '<span class="ad-app__t"></span>' +
        '<span class="ad-app__v"></span></a>');
      t.querySelector('img').src = src;
      t.querySelector('.ad-app__t').textContent = a.t;
      t.querySelector('.ad-app__v').textContent = cerrada ? 'En mantenimiento' : (v ? 'v ' + v : 'Leyendo versión…');
      if (urls[a.app]) t.href = urls[a.app]; else t.removeAttribute('href');
      z.appendChild(t);
    });
  }

  function burbuja(acc, n, que, vacio) {
    if (!acc) return;
    var bb = acc.querySelector('.acceso__burbuja');
    if (bb) bb.parentNode.removeChild(bb);
    var p = acc.querySelector('.acceso__p');
    if (!acc.__texto && p) acc.__texto = p.textContent;
    if (n) { acc.insertAdjacentHTML('beforeend', '<b class="acceso__burbuja rv-burbuja" aria-label="' + n + ' ' + que + '">' + (n > 99 ? '99+' : n) + '</b>'); if (p) p.textContent = acc.__texto; }
    else if (p && vacio) p.textContent = acc.__texto;
  }

  function acceso(titulo, texto, medio, al) {
    var b = K.nodo(
      '<button type="button" class="kit-tarjeta acceso">' +
      '  <span class="acceso__img acceso__img--icono" aria-hidden="true">' + K.icono(ICONO_INI[titulo] || 'documento', 40) + '</span>' +
      '  <span class="acceso__txt">' +
      '    <span class="acceso__t">' + K.esc(frase(titulo)) + '</span>' +
      '    <span class="acceso__p">' + K.esc(texto) + '</span>' +
      '  </span>' +
      '</button>'
    );
    b.addEventListener('click', function () { K.vibrar(8); al(); });
    return b;
  }

  /** Sin imagen en ALCALDIA-MEDIOS para la acción: el icono del kit, del mismo tamaño. */
  function accesoIcono(titulo, texto, icono, al) {
    var b = K.nodo(
      '<button type="button" class="kit-tarjeta acceso">' +
      '  <span class="acceso__img acceso__img--icono" aria-hidden="true">' + K.icono(ICONO_INI[titulo] || icono, 40) + '</span>' +
      '  <span class="acceso__txt">' +
      '    <span class="acceso__t">' + K.esc(frase(titulo)) + '</span>' +
      '    <span class="acceso__p">' + K.esc(texto) + '</span>' +
      '  </span>' +
      '</button>'
    );
    b.addEventListener('click', function () { K.vibrar(8); al(); });
    return b;
  }

  /* 24/10 · lo que el asistente (js/asistente-app.js) lee de la app, sin viajar */
  window.ADMIN_APP = {
    arranque: function () { return ARRANQUE; },
    yo: function () { return YO || {}; },
    puede: puede,
    permiso: function (v) { return PERMISO[v] || v; },
    cifras: function () { return cifrasDe(ARRANQUE || {}); },
    versiones: function () { return VERSIONES; },
    apps: function () { return APPS; },
    abrirFoto: abrirFoto,
    vistaActual: vistaActual,
    irA: irA
  };

  /* ══════════════ auxiliares ══════════════ */

  function saludoDelDia() {
    var h = new Date().getHours();
    return h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches');
  }

  function fechaHumana(d) {
    var dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    var meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
                 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return dias[d.getDay()] + ' ' + d.getDate() + ' de ' + meses[d.getMonth()];
  }

  function nombreCorto(n) {
    var p = String(n || '').trim().split(/\s+/);
    if (!p[0]) return '';
    return p.length > 1 ? (p[0] + ' ' + p[1]) : p[0];
  }

  function errorCaja(e, alReintentar) {
    var msg = (e && e.message) ? e.message : 'No se pudo cargar.';
    var c = K.nodo(
      '<section class="kit-tarjeta error">' +
      '  <p class="error__t">' + K.esc(msg) + '</p>' +
      '  <button type="button" class="kit-btn kit-btn--plano">Reintentar</button>' +
      '</section>'
    );
    c.querySelector('button').addEventListener('click', function () {
      if (alReintentar) alReintentar(); else enrutar();
    });
    return c;
  }
}());
