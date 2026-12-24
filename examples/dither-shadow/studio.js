/* Dither Shadow Studio — the dither-shadow tool for Playground.

   Playground (packages/playground) is the window: menus, pairings, tabs,
   rail, canvas, drawer, dock, status bar. This file is everything that is
   about dithered shadows — the specs, their states and stepped transitions,
   the preview components, the baked and runtime exports — handed to
   Playground.mount() as one tool. It needs dither-shadow.js loaded first. */

(function () {
  'use strict';

  // Streamline "Pixel Mono – Free", CC BY 4.0. 32x32 grid.
  var ICONS = {
    bread: '<path fill="currentColor" d="M30.47 4.57h-1.52V3.05h-1.53V1.52h-3.04V0H7.61v1.52h10.67v1.53h3.05v1.52h1.52V6.1h1.53v7.61h-1.53v1.53h-1.52v15.24H4.57V32H25.9v-1.52h1.52v-1.53h1.53v-1.52h1.52V13.71H32V6.1h-1.53z"/><path fill="currentColor" d="M15.23 21.33h1.53v1.53h-1.53Zm-1.52-3.04h1.52v1.52h-1.52Zm-4.57 4.57h6.09v1.52H9.14Zm0-4.57h1.52v1.52H9.14Zm-1.53 3.04h1.53v1.53H7.61ZM4.57 1.52h3.04v1.53H4.57ZM3.04 15.24h1.53v15.24H3.04Zm0-12.19h1.53v1.52H3.04ZM1.52 13.71h1.52v1.53H1.52Zm0-9.14h1.52V6.1H1.52ZM0 6.1h1.52v7.61H0Z"/>',
    run: '<path fill="currentColor" d="M10 3H8v2H6v2h2V5h2v2h2v2h-2v2H8v2H6v2H4v-2H2v2h2v2h2v-2h4v2h2v2h-2v2h2v-2h2v-2h-2v-4h2v-2h2v2h2v2h2v-2h2v-2h-2v2h-2v-2h-2V9h2V5h-4v2h-2V5h-2z"/>',
    harddisk: '<path fill="currentColor" d="M28.95 1.53h1.53v28.95h-1.53ZM3.05 30.48h25.9V32H3.05Zm22.86-3.05h1.52v1.53h-1.52Zm0-6.09h-1.53v1.52h-1.52v1.52h-1.53v1.53h6.1v-6.1h-1.52zm0-18.29h1.52v1.52h-1.52Zm-1.53 6.1h1.53v7.61h-1.53Zm-1.52 7.61h1.52v3.05h-1.52Zm0-10.66h1.52v3.05h-1.52Z"/><path fill="currentColor" d="M19.81 19.81h3.05v1.53h-3.05Zm1.52-9.14h1.53v3.05h-1.53Zm-1.52-6.1h3.05V6.1h-3.05Zm0 4.58h1.52v1.52h-1.52Zm-3.05-1.53h3.05v1.53h-3.05Zm-4.57-4.57h7.62v1.52h-7.62Zm0 18.29h7.62v1.52h-7.62Zm4.57-9.15h1.53v1.53h-1.53Zm-1.52 1.53h1.52v1.52h-1.52Zm0-3.05h1.52v1.52h-1.52Zm-1.53 1.52h1.53v1.53h-1.53Zm-1.52 4.57h1.52v1.53h-1.52Zm-1.52 1.53h1.52v1.52h-1.52Zm-1.53 1.52h1.53v1.53H9.14Zm0-15.24h3.05V6.1H9.14Zm1.53 18.29H9.14v-1.52H7.62v1.52H4.57v3.05h6.1zm-3.05-6.1h1.52v1.53H7.62Zm0-10.66h1.52v3.05H7.62ZM6.1 9.15h1.52v7.61H6.1ZM4.57 27.43H6.1v1.53H4.57Zm0-24.38H6.1v1.52H4.57ZM3.05 0h25.9v1.53H3.05ZM1.52 1.53h1.53v28.95H1.52Z"/>',
    cog: '<path fill="currentColor" d="M29.715 14.48v3.05h-1.52v1.52h3.04v-6.1h-3.04v1.53zm-3.05 9.14h1.53v1.52h-1.53Zm0-4.57h1.53v3.05h-1.53Zm0-9.14h1.53v3.04h-1.53Zm0-3.05h1.53v1.52h-1.53Zm-1.52 18.28h1.52v1.53h-1.52Zm0-3.04h1.52v1.52h-1.52Zm0-13.72h1.52v1.53h-1.52Zm0-3.04h1.52v1.52h-1.52Zm-1.53 21.33h1.53v1.52h-1.53Zm0-13.72h1.53v6.1h-1.53Zm0-9.14h1.53v1.53h-1.53Zm-1.52 21.33h1.52v1.53h-1.52Zm0-6.09h1.52v3.05h-1.52Zm0-9.14h1.52v3.04h-1.52Zm0-4.57h1.52v1.52h-1.52Zm-3.05 21.33h3.05v1.52h-3.05Zm0-4.57h3.05v1.52h-3.05Zm0-13.72h3.05v1.53h-3.05Zm0-4.57h3.05v1.53h-3.05Zm-1.52 25.91h-3.05v-1.53h-1.52v3.05h6.09v-3.05h-1.52zm-4.57-6.1h6.09v1.52h-6.09Zm1.52-4.57h3.05v-1.52h1.52v-3.05h-1.52v-1.53h-3.05v1.53h-1.52v3.05h1.52zm-1.52-12.19h6.09v1.52h-6.09Zm1.52-4.57h3.05v1.52h1.52V.76h-6.09v3.05h1.52zm-4.57 24.38h3.05v1.52h-3.05Zm0-4.57h3.05v1.52h-3.05Zm0-13.72h3.05v1.53h-3.05Zm0-4.57h3.05v1.53h-3.05Zm-1.52 21.33h1.52v1.53h-1.52Zm0-6.09h1.52v3.05h-1.52Zm0-9.14h1.52v3.04h-1.52Zm0-4.57h1.52v1.52h-1.52Zm-1.53 21.33h1.53v1.52h-1.53Zm0-13.72h1.53v6.1h-1.53Zm0-9.14h1.53v1.53h-1.53Zm-1.52 21.33h1.52v1.53h-1.52Zm0-3.04h1.52v1.52h-1.52Zm0-13.72h1.52v1.53h-1.52Zm0-3.04h1.52v1.52h-1.52Zm-1.52 18.28h1.52v1.52h-1.52Zm0-4.57h1.52v3.05h-1.52Zm0-9.14h1.52v3.04h-1.52Zm0-3.05h1.52v1.52h-1.52Zm0 10.67h-1.53v-3.05h1.53v-1.53H.765v6.1h3.05z"/>',
    lock: '<path fill="currentColor" d="M25.905 13.71h1.52v15.24h-1.52Zm-1.53 15.24h1.53v1.53h-1.53Zm-16.76 1.53h16.76V32H7.615Zm13.72-28.96h1.52v1.53h-1.52Zm-3.05 18.29h-1.52v-1.52h1.52v-1.53h-4.57v1.53h-1.53v3.04h1.53v1.53h1.52v4.57h1.53v-4.57h1.52v-1.53h1.52v-3.04h-1.52zM10.665 0h10.67v1.52h-10.67Zm-1.52 1.52h1.52v1.53h-1.52Zm16.76 12.19v-1.52h-1.53V3.05h-1.52v9.14H9.145V3.05h-1.53v9.14h-1.52v1.52zM6.095 28.95h1.52v1.53h-1.52Z"/><path fill="currentColor" d="M4.575 13.71h1.52v15.24h-1.52Z"/>',
    image: '<path fill="currentColor" d="M30.48 16.76h-1.53v1.52h1.53v7.62H32V6.09h-1.52z"/><path fill="currentColor" d="M28.95 25.9h1.53v1.53h-1.53Zm0-21.33h1.53v1.52h-1.53Zm-1.52 7.62h1.52v1.52h-1.52ZM13.72 27.43V25.9h-3.05v1.53H3.05v1.52h25.9v-1.52zm12.19-10.67h-1.53v-1.52h-4.57v1.52h-1.52v1.52h-3.05v1.53h3.05v1.52h1.52v1.52h3.05v-1.52h3.05v-1.52h3.04v-1.53h-3.04zm0-3.05h1.52v1.53h-1.52Zm-4.57-3.05h1.52v3.05h-1.52Zm-4.58 12.19h3.05v1.53h-3.05Zm0-9.14h1.53v1.53h-1.53Zm-1.52-1.52h1.52v1.52h-1.52Zm-1.52 12.19h3.04v1.52h-3.04Zm-1.53-7.62h3.05v1.52h-3.05Zm-4.57-1.52h4.57v1.52H7.62Zm-3.05 1.52h3.05v1.52H4.57ZM3.05 3.05h25.9v1.52H3.05Zm0 15.23h1.52v1.53H3.05ZM1.53 25.9h1.52v1.53H1.53Zm0-21.33h1.52v1.52H1.53Zm0 16.76h1.52v-1.52H1.53V6.09H0V25.9h1.53z"/>',
    folder: '<path fill="currentColor" d="M30.472 3.045h-1.52v-1.52h-1.52v-1.53H6.092v12.2h-4.57v1.52h7.62v-1.52h-1.52V1.525h16.76v6.09h6.09v15.24h-1.52v3.05h1.52v4.57h1.53v-25.9h-1.53zm-22.85 27.43h22.85v1.52H7.622Z"/><path fill="currentColor" d="M27.432 19.805h1.52v3.05h-1.52Zm-1.53-3.04h1.53v3.04h-1.53Zm-15.23-1.53h15.23v1.53h-15.23Zm9.14-7.62h1.52v1.53h-1.52Zm-4.57 3.05h4.57v1.53h-4.57Zm-1.53-3.05h1.53v1.53h-1.53Zm-4.57 6.1h1.53v1.52h-1.53Zm-3.05 13.71h1.53v3.05h-1.53Zm-1.52-3.04h1.52v3.04h-1.52Zm-1.52-3.05h1.52v3.05h-1.52Zm-1.53-3.05h1.53v3.05h-1.53Zm-1.52-4.57h1.52v4.57H.002Z"/>',
    search: '<path fill="currentColor" d="M24.38 19.81h-1.53v3.05h-3.04v1.52h-3.05v1.52h4.57v1.53h1.52v1.52h1.53v1.53h1.52V32h1.53v-1.52h1.52v-1.53h1.52v-1.52H32V25.9h-1.53v-1.52h-1.52v-1.52h-1.52v-1.53H25.9v-4.57h-1.52zm1.52-9.14h1.53v6.09H25.9Zm-1.52-3.05h1.52v3.05h-1.52Zm-1.53-3.05h1.53v3.05h-1.53Zm-1.52 7.62h1.52v3.05h-1.52Zm-1.52-3.05h1.52v3.05h-1.52Zm0-6.09h3.04v1.52h-3.04Zm-3.05 4.57h3.05v1.52h-3.05Zm0-6.1h3.05v1.53h-3.05ZM13.71 6.1h3.05v1.52h-3.05Zm-3.05 19.8h6.1v1.53h-6.1Zm0-25.9h6.1v1.52h-6.1ZM7.62 24.38h3.04v1.52H7.62Zm0-22.86h3.04v1.53H7.62ZM4.57 22.86h3.05v1.52H4.57Zm0-19.81h3.05v1.52H4.57ZM3.05 19.81h1.52v3.05H3.05Zm0-15.24h1.52v3.05H3.05ZM1.52 16.76h1.53v3.05H1.52Zm0-9.14h1.53v3.05H1.52ZM0 10.67h1.52v6.09H0Z"/>',
    database: '<path fill="currentColor" d="M28.19 27.43h1.53v-1.52h1.52V6.1h-1.52v1.52h-1.53v1.52h-4.57v1.53H8.38v1.52H22.1v7.62h1.52v-1.52h4.57v-1.53h1.53v1.53h-1.53v1.52h-4.57v1.52H22.1v7.62H8.38v1.53h15.24v-1.53h4.57zM26.67 4.57h3.05V6.1h-3.05ZM22.1 3.05h4.57v1.52H22.1Z"/><path fill="currentColor" d="M8.38 19.81H22.1v1.52H8.38Zm1.53 4.57h4.57v1.53H9.91Zm0-9.14h4.57v1.52H9.91Zm0-13.72H22.1v1.53H9.91Zm-6.1 25.91h4.57v1.52H3.81Zm0-9.14h4.57v1.52H3.81Zm0-9.15h4.57v1.53H3.81Zm1.52-6.09h4.58v1.52H5.33ZM3.81 21.33h3.05v3.05H3.81Zm0-9.14h3.05v3.05H3.81ZM2.29 4.57h3.04V6.1H2.29Zm0 21.34h1.52v1.52H2.29Zm0-7.62h1.52v-1.53H2.29V9.14h1.52V7.62H2.29V6.1H.76v19.81h1.53z"/>',
    calendar: '<path fill="currentColor" d="M2.29 9.14h27.42v21.34h1.53V4.57h-1.53V3.05h-4.57V6.1h-1.52V3.05H8.38V6.1H6.86V3.05H2.29v1.52H.76v25.91h1.53zm0 21.34h27.42V32H2.29ZM23.62 0h1.52v3.05h-1.52Z"/><path fill="currentColor" d="M17.52 15.24v6.09h4.57v3.05h-4.57v1.52h6.1v-6.09h-4.57v-3.05h4.57v-1.52zm-4.57 0h-1.52v1.52H8.38v1.53h3.05v6.09H8.38v1.52H16v-1.52h-3.05zM6.86 0h1.52v3.05H6.86Z"/>',
    check: '<path fill="currentColor" d="M28.955 15.245h1.52v1.52h-1.52Zm-1.53 1.52h1.53v1.52h-1.53Zm0-3.05h1.53v1.53h-1.53Zm-1.52 4.57h1.52v1.53h-1.52Zm0-6.09h1.52v1.52h-1.52Zm-1.52 12.19h-4.58v1.52h6.1v-6.09h-1.52zm-9.15-7.62h-1.52v-1.52h-1.53v-1.53h-1.52v1.53h-1.52v1.52h1.52v1.52h1.52v1.53h1.53v1.52h1.52v-1.52h1.53v-1.53h1.52v-1.52h1.52v-1.52h1.53v-1.53h1.52v-1.52h-1.52v-1.53h-1.53v1.53h-1.52v1.52h-1.52v1.53h-1.53zm9.15-9.14v4.57h1.52v-6.1h-6.1v1.53zm-6.1 18.28h1.52v1.53h-1.52Zm0-21.33h1.52v1.52h-1.52Zm-1.52 22.86h1.52v1.52h-1.52Zm0-24.38h1.52v1.52h-1.52Zm-1.53 25.9h1.53v1.52h-1.53Zm0-27.43h1.53v1.53h-1.53Zm-1.52 25.91h1.52v1.52h-1.52Zm0-24.38h1.52v1.52h-1.52Zm-1.53 22.85h1.53v1.53h-1.53Zm0-21.33h1.53v1.52h-1.53Zm-4.57 19.81v-4.57h-1.52v6.09h6.09v-1.52z"/><path fill="currentColor" d="M7.615 7.625h4.57v-1.53h-6.09v6.1h1.52zm-3.04 10.66h1.52v1.53h-1.52Zm0-6.09h1.52v1.52h-1.52Zm-1.53 4.57h1.53v1.52h-1.53Zm0-3.05h1.53v1.53h-1.53Zm-1.52 1.53h1.52v1.52h-1.52Z"/>',
    download: '<path fill="currentColor" d="M28.955 25.9h1.52v3.05h-1.52Zm-1.52-3.04h1.52v3.04h-1.52Zm-24.38 6.09v1.53h1.52V32h22.86v-1.52h1.52v-1.53zm18.28-19.81h4.57v1.53h-4.57Zm-7.62 16.76h4.57v1.53h-4.57Zm0-22.85h4.57v1.52h-4.57Zm0-3.05h4.57v1.52h-4.57Zm0 13.71h-3.05v1.53h1.53v1.52h1.52v1.52h1.53v1.53h1.52v-1.53h1.52v-1.52h1.53v-1.52h1.52v-1.53h-3.05V6.09h-4.57zm-7.62-4.57h4.57v1.53h-4.57Z"/><path fill="currentColor" d="M27.435 22.86V10.67h-1.53v10.66H6.095V10.67h-1.52v12.19zm-24.38 0h1.52v3.04h-1.52Zm-1.53 3.04h1.53v3.05h-1.53Z"/>',
    floppy: '<path fill="currentColor" d="M30.47 3.05H32v27.43h-1.53Zm-1.52-1.53h1.52v1.53h-1.52Zm-1.52 15.24H25.9v13.72H6.09V16.76H4.57v13.72H1.52V32h28.95v-1.52h-3.04zm-9.15-7.62h6.1V3.05h-6.1Zm1.53-4.57h1.52v3.05h-1.52Z"/><path fill="currentColor" d="M9.14 25.9h13.71v1.53H9.14Zm0-4.57h13.71v1.53H9.14Zm-3.05-6.09H25.9v1.52H6.09Zm-1.52-6.1h1.52V1.52h3.05v7.62H6.09v1.53h3.05v1.52h18.29V1.52h1.52V0H3.05v1.52h1.52Zm6.09-7.62H25.9v9.15H10.66Zm-9.14 0h1.53v1.53H1.52ZM0 3.05h1.52v27.43H0Z"/>',
    user: '<path fill="currentColor" d="M30.48 18.285H32v1.53h-1.52Zm-3.05-1.52h3.05v1.52h-3.05Zm0-3.05h1.52v1.53h-1.52Z"/><path fill="currentColor" d="M22.86 15.245v-3.05h-1.52v-1.53h-1.53v-3.04h1.53v-1.53h6.09v1.53h1.52v6.09h1.53v-9.14h-1.53v-1.53h-1.52v-1.52h-6.09v1.52h-1.53v1.53h-1.52v4.57h-4.57v-4.57h-1.53v-1.53h-1.52v-1.52h-6.1v1.52H3.05v1.53H1.53v9.14h1.52v-6.09h1.52v-1.53h6.1v1.53h1.52v3.04h-1.52v1.53H9.15v3.05H4.57v1.52h4.58v6.09h1.52v-7.61h1.52v-1.53h7.62v1.53h1.53v7.61h1.52v-6.09h4.57v-1.52zm1.52 13.71h1.53v1.52h-1.53Zm-1.52-1.52h1.52v1.52h-1.52Zm-3.05-1.53h3.05v1.53h-3.05Zm0-3.05h1.53v1.53h-1.53Z"/><path fill="currentColor" d="M18.29 16.765h1.52v3.05h-1.52Zm-6.1 7.62h7.62v1.52h-7.62Zm1.53-3.05h4.57v1.52h-4.57Zm-1.53-4.57h1.53v3.05h-1.53Zm-1.52 6.09h1.52v1.53h-1.52Zm-1.52 3.05h3.04v1.53H9.15Zm-1.53 1.53h1.53v1.52H7.62Zm-1.52 1.52h1.52v1.52H6.1Zm-3.05-15.24h1.52v1.53H3.05Zm-1.52 3.05h3.04v1.52H1.53ZM0 18.285h1.53v1.53H0Z"/>',
    alert: '<path fill="currentColor" d="M30.48 27.43H32v3.05h-1.52Zm-1.53-3.05h1.53v3.05h-1.53Zm-27.43 6.1h28.96V32H1.52Zm25.91-9.15h1.52v3.05h-1.52Zm-1.53-3.04h1.53v3.04H25.9Zm-1.52-3.05h1.52v3.05h-1.52Zm-1.52-3.05h1.52v3.05h-1.52Zm-1.53-3.05h1.53v3.05h-1.53Zm-1.52-3.05h1.52v3.05h-1.52Zm-1.52-3.04h1.52v3.04h-1.52Zm0 18.28h-4.58v1.53h-1.52v4.57h1.52v1.52h4.58v-1.52h1.52v-4.57h-1.52zm0-12.19h-4.58v1.53h-1.52v6.09h1.52v3.05h4.58v-3.05h1.52v-6.09h-1.52Zm0 6.1h-1.53v-3.05h-1.52v-1.52h1.52v1.52h1.53ZM16.76 1.52h1.53v1.53h-1.53ZM15.24 0h1.52v1.52h-1.52Zm-1.53 1.52h1.53v1.53h-1.53Zm-1.52 1.53h1.52v3.04h-1.52Zm-1.52 3.04h1.52v3.05h-1.52ZM9.14 9.14h1.53v3.05H9.14Zm-1.52 3.05h1.52v3.05H7.62Zm-1.53 3.05h1.53v3.05H6.09Zm-1.52 3.05h1.52v3.04H4.57Zm-1.52 3.04h1.52v3.05H3.05Zm-1.53 3.05h1.53v3.05H1.52ZM0 27.43h1.52v3.05H0Z"/>',
    bin: '<path fill="currentColor" d="M25.905 8.38v16.76h1.53V8.38h3.04V6.86h-1.52V5.33h-6.1V2.28h-1.52v3.05h-10.67V2.28h-1.52v3.05h-6.09v1.53h-1.53v1.52h3.05v16.76h1.52V8.38zm-1.52 16.76h1.52v4.57h-1.52Zm-16.76 4.57h16.76v1.53H7.625Z"/><path fill="currentColor" d="M21.335 11.43h1.52v12.19h-1.52Zm-1.52 12.19h1.52v3.04h-1.52Zm-4.57-12.19h1.52v15.23h-1.52ZM10.665.76h10.67v1.52h-10.67Zm0 22.86h1.53v3.04h-1.53Zm-1.52-12.19h1.52v12.19h-1.52Zm-3.05 13.71h1.53v4.57h-1.53Z"/>',
    eye: '<path fill="currentColor" d="M29.71 14.475h1.53v3.05h-1.53Zm-1.52 3.05h1.52v1.52h-1.52Zm0-4.57h1.52v1.52h-1.52Zm-1.52 6.09h1.52v1.53h-1.52Zm0-7.62h1.52v1.53h-1.52Zm-3.05 9.15h3.05v1.52h-3.05Zm0-10.67h3.05v1.52h-3.05Zm-3.05 12.19h3.05v1.52h-3.05Zm0-9.14h1.52v6.09h-1.52Zm0-4.57h3.05v1.52h-3.05Zm-1.52 10.66h1.52v1.53h-1.52Zm0-7.62h1.52v1.53h-1.52Zm-7.62 12.19h9.14v1.53h-9.14Zm1.52-3.04h6.1v1.52h-6.1Zm4.57-7.62h-3.04v1.52h-1.53v3.05h1.53v1.52h3.04v-1.52h1.53v-3.05h-1.53zm-4.57-3.05h6.1v1.52h-6.1Zm-1.52-3.05h9.14v1.53h-9.14Z"/><path fill="currentColor" d="M11.43 19.045h1.52v1.53h-1.52Zm0-7.62h1.52v1.53h-1.52Zm-3.05 10.67h3.05v1.52H8.38Zm1.52-9.14h1.53v6.09H9.9Zm-1.52-4.57h3.05v1.52H8.38Zm-3.05 12.19h3.05v1.52H5.33Zm0-10.67h3.05v1.52H5.33Zm-1.52 9.14h1.52v1.53H3.81Zm0-7.62h1.52v1.53H3.81Zm-1.52 6.1h1.52v1.52H2.29Zm0-4.57h1.52v1.52H2.29Zm-1.53 1.52h1.53v3.05H.76Z"/>',
    filter: '<path fill="currentColor" d="M28.955 4.57h1.52v7.62h-1.52Zm-1.52 7.62h1.52v1.52h-1.52Zm0-9.14h1.52v1.52h-1.52Zm-1.53 10.66h1.53v1.53h-1.53Zm-1.52 1.53h1.52v1.52h-1.52Z"/><path fill="currentColor" d="M24.385 3.05H7.625v1.52h-3.05v3.05h3.05v1.52h3.04v1.53h10.67V9.14h3.05V7.62h3.05V4.57h-3.05zm0-1.53h3.05v1.53h-3.05Zm-1.53 15.24h1.53v1.53h-1.53Zm-1.52 1.53h1.52v1.52h-1.52Zm-1.52 1.52h1.52v1.52h-1.52Zm-1.53 1.52h1.53v7.62h-1.53Zm-1.52 7.62h1.52v1.53h-1.52Zm-3.05 1.53h3.05V32h-3.05Zm-1.52-9.15h1.52v9.15h-1.52Zm-1.53-1.52h1.53v1.52h-1.53Zm-1.52-1.52h1.52v1.52h-1.52ZM7.625 0h16.76v1.52H7.625Zm0 16.76h1.52v1.53h-1.52Zm-1.53-1.52h1.53v1.52h-1.53ZM4.575 1.52h3.05v1.53h-3.05Zm0 12.19h1.52v1.53h-1.52Zm-1.52-1.52h1.52v1.52h-1.52Zm0-9.14h1.52v1.52h-1.52Zm-1.53 1.52h1.53v7.62h-1.53Z"/>',
    next: '<path fill="currentColor" d="M30.48 9.14h-1.53V6.09h-1.52V4.57h-1.52V3.05h-3.05V1.52h-3.05V0h-7.62v1.52H9.14v1.53H6.1v1.52H4.57v1.52H3.05v3.05H1.52v3.05H0v7.62h1.52v3.05h1.53v3.04h1.52v1.53H6.1v1.52h3.04v1.53h3.05V32h7.62v-1.52h3.05v-1.53h3.05v-1.52h1.52V25.9h1.52v-3.04h1.53v-3.05H32v-7.62h-1.52Zm-4.57 6.1h-1.53v1.52h-1.52v1.53h-1.53v1.52h-1.52v1.52h-1.52v-3.04h-6.1v1.52h-1.52v1.52h1.52v1.53h1.52v1.52H9.14v-1.52H7.62v-1.53H6.1v-7.62h1.52v-1.52h1.52v-1.52h9.15V7.62h1.52v1.52h1.52v1.53h1.53v1.52h1.52v1.52h1.53Z"/>',
    bell: '<path fill="currentColor" d="M30.48 3.05H32v1.52h-1.52Zm-1.53 1.52h1.53v1.52h-1.53Zm-4.57-3.05h6.1v1.53h-6.1Zm3.05 22.86h1.52v3.05h-1.52Zm0-18.29h1.52v1.53h-1.52Zm-1.52 21.34h1.52v1.52h-1.52Zm0-4.57h1.52v1.52h-1.52Zm0-12.19H32v1.52h-6.09Zm0-3.05h1.52v1.52h-1.52Zm-1.53 7.62h1.53v7.62h-1.53Zm0-6.1h1.53v1.53h-1.53Zm-1.52 19.81h3.05v1.53h-3.05Zm0-3.05h1.52v1.53h-1.52Zm0-13.71h1.52v3.05h-1.52ZM12.19 27.43h1.53v1.52h4.57v-1.52h1.52V25.9h3.05v-1.52H9.15v1.52h3.04zm9.15-16.76h1.52v1.52h-1.52ZM9.15 30.48h13.71V32H9.15Zm9.14-21.34h3.05v1.53h-3.05Zm-4.57-1.52h4.57v1.52h-4.57Zm-3.05 1.52h3.05v1.53h-3.05Zm-1.52 1.53h1.52v1.52H9.15Zm0-9.15h1.52v1.53H9.15ZM6.1 28.95h3.05v1.53H6.1Zm1.52-3.05h1.53v1.53H7.62Zm0-13.71h1.53v3.05H7.62Zm0-6.1h3.05v1.53H7.62Zm0-3.04h1.53v1.52H7.62ZM6.1 0h3.05v1.52H6.1Zm0 15.24h1.52v7.62H6.1Zm0-10.67h1.52v1.52H6.1ZM4.57 27.43H6.1v1.52H4.57Zm0-4.57H6.1v1.52H4.57Zm-1.52 1.52h1.52v3.05H3.05Zm0-12.19h1.52v1.52H3.05Zm-1.52 4.57h3.04v1.52H1.53Zm0-3.05h1.52v1.53H1.53ZM0 10.67h3.05v1.52H0Zm0 4.57h1.53v1.52H0Z"/>',
  };

  // Most icons are Streamline, drawn on 32 units; the runner is from
  // pixelarticons, drawn on 24. Each needs its own viewBox or it crops.
  /* Panel icons: Streamline Pixel, like the rest of the app's icons and the
     export tab beside them, so the dock rail and the phone tab bar are one
     set. 32-unit grid. */
  ICONS.pnlCharacter = "<path fill=\"currentColor\" d=\"M29.72 8.38h1.52V16h-1.52ZM28.19 16h1.53v3.05h-1.53Zm0-10.67h1.53v3.05h-1.53Zm-1.52 13.72h1.52v1.52h-1.52Zm0-15.24h1.52v1.52h-1.52Zm-1.53 16.76h1.53v1.53h-1.53Zm0-9.14h1.53v6.09h-1.53ZM23.62 22.1h1.52v1.52h-1.52Zm0-4.58h1.52v1.53h-1.52Zm0-15.23h3.05v1.52h-3.05ZM22.1 23.62h1.52v1.52H22.1Zm0-4.57h1.52v1.52H22.1Zm-1.53-9.14h4.57v1.52h-4.57Zm0 15.23h1.53v1.53h-1.53Zm-1.52 1.53h1.52v1.52h-1.52ZM16 20.57h6.1v1.53H16Zm3.05-9.14h1.52v1.52h-1.52Zm0-3.05h3.05V6.86h1.52V5.33H22.1V3.81h-3.05v1.52h-1.52v1.53h1.52zm-1.52 19.81h1.52v1.52h-1.52Zm0-15.24h1.52v1.53h-1.52ZM16 14.48h1.53V16H16ZM8.38 29.71h9.15v1.53H8.38ZM14.48 16H16v4.57h-1.52ZM12.95.76h10.67v1.53H12.95Zm1.53 21.34h-3.05v1.52H9.91v3.05h1.52v1.52h3.05v-1.52H16v-3.05h-1.52zM9.91 2.29h3.04v1.52H9.91Zm0 10.66h3.04v-1.52h1.53V8.38h-1.53V6.86H9.91v1.52H8.38v3.05h1.53zm-4.57 7.62h3.04v-1.52h1.53V16H8.38v-1.52H5.34V16H3.81v3.05h1.53zM6.86 3.81h3.05v1.52H6.86Zm0 24.38h1.52v1.52H6.86Zm-3.05-1.52h3.05v1.52H3.81ZM5.34 5.33h1.52v1.53H5.34ZM3.81 6.86h1.53v3.05H3.81ZM2.29 23.62h1.52v3.05H2.29Zm0-13.71h1.52v3.04H2.29ZM.76 12.95h1.53v10.67H.76Z\"/>";
  ICONS.pnlElevation = "<path fill=\"currentColor\" d=\"M29.715 8.38h1.52V9.9h-1.52Zm-3.05 1.52h3.05v1.53h-3.05Zm0-3.04h3.05v1.52h-3.05Zm-3.05 16.76v1.52h-3.04v1.53h-3.05v1.52h-3.05v-1.52h-3.05v-1.53h-3.04v-1.52h-3.05v-1.53H.765v1.53h1.52v1.52h3.05v1.53h3.05v1.52h3.04v1.52h3.05v1.53h3.05v-1.53h3.05v-1.52h3.04v-1.52h3.05v-1.53h3.05v-1.52h1.52v-1.53h-4.57v1.53z\"/><path fill=\"currentColor\" d=\"M23.615 19.05v1.52h-3.04v1.52h-3.05v1.53h-3.05v-1.53h-3.05v-1.52h-3.04v-1.52h-3.05v-1.53H.765v1.53h1.52v1.52h3.05v1.52h3.05v1.53h3.04v1.52h3.05v1.53h3.05v-1.53h3.05v-1.52h3.04v-1.53h3.05v-1.52h3.05v-1.52h1.52v-1.53h-4.57v1.53z\"/><path fill=\"currentColor\" d=\"M23.615 14.48V16h-3.04v1.52h-3.05v1.53h-3.05v-1.53h-3.05V16h-3.04v-1.52h-3.05v-1.53H.765v1.53h1.52V16h3.05v1.52h3.05v1.53h3.04v1.52h3.05v1.52h3.05v-1.52h3.05v-1.52h3.04v-1.53h3.05V16h3.05v-1.52h1.52v-1.53h-4.57v1.53zm0-3.05h3.05v1.52h-3.05Zm0-6.1h3.05v1.53h-3.05Z\"/><path fill=\"currentColor\" d=\"M20.575 12.95h3.04v1.53h-3.04Zm0-9.14h3.04v1.52h-3.04Zm-3.05 10.67h3.05V16h-3.05Zm0-12.19h3.05v1.52h-3.05ZM14.475 16h3.05v1.52h-3.05Zm0-15.24h3.05v1.53h-3.05Zm-3.05 13.72h3.05V16h-3.05Zm0-12.19h3.05v1.52h-3.05Zm-3.04 10.66h3.04v1.53h-3.04Zm0-9.14h3.04v1.52h-3.04Zm-3.05 7.62h3.05v1.52h-3.05Zm0-6.1h3.05v1.53h-3.05ZM2.285 9.9h3.05v1.53h-3.05Zm0-3.04h3.05v1.52h-3.05ZM.765 8.38h1.52V9.9H.765Z\"/>";
  ICONS.pnlTransition = "<path fill=\"currentColor\" d=\"M25.91 11.43h3.04V8.38h-1.52V6.85h-3.05V9.9h1.53zm0 3.04h1.52v10.67h-1.52Zm-1.53 10.67h1.53v3.05h-1.53Zm0-13.71h1.53v3.04h-1.53Zm-1.52 10.66h1.52v1.53h-1.52Zm0-3.05h1.52v1.53h-1.52Zm0-3.04h1.52v1.52h-1.52Zm-1.52 12.19h3.04v1.52h-3.04Zm0-3.05h1.52v1.52h-1.52Zm0-12.19h1.52v1.52h-1.52Zm0-3.05h3.04v1.53h-3.04Zm0-7.62h1.52v3.05h-1.52Zm-7.62 18.29h1.52v1.52h1.52v-1.52h4.58v-1.53h-4.58V16h-1.52v3.04h-1.52zm-3.05 9.14h10.67v1.53H10.67Zm7.62-3.05h1.52v1.53h-1.52Zm0-15.23h1.52v1.52h-1.52Zm-3.05 15.23h1.52v1.53h-1.52Zm0-15.23h1.52v1.52h-1.52Zm-3.05 15.23h1.53v1.53h-1.53Zm0-15.23h1.53v1.52h-1.53Zm9.15-1.53V8.38h-3.05V6.85h3.05V5.33h-1.53V2.28h1.53V.76H10.67v1.52h1.52v3.05h-1.52v1.52h3.05v1.53h-3.05V9.9Zm-4.58-7.62h1.53v3.05h-1.53Zm0 6.1h-1.52V6.85h1.52Zm-3.04-6.1h1.52v3.05h-1.52Zm-6.1 25.91h3.05v1.52H7.62Zm1.53-3.05h1.52v1.52H9.15Zm0-12.19h1.52v1.52H9.15Z\"/><path fill=\"currentColor\" d=\"M9.15 2.28h1.52v3.05H9.15ZM7.62 22.09h1.53v1.53H7.62Zm0-3.05h1.53v1.53H7.62Zm0-3.04h1.53v1.52H7.62Zm0-6.1h3.05v1.53H7.62ZM6.1 25.14h1.52v3.05H6.1Zm0-13.71h1.52v3.04H6.1ZM4.57 6.85v1.53H3.05v3.05H6.1V9.9h1.52V6.85zm0 7.62H6.1v10.67H4.57Z\"/>";
  ICONS.pnlApply = "<path fill=\"currentColor\" d=\"M30.48 22.85H32v6.1h-1.52Zm-1.53 6.1h1.53v1.52h-1.53Zm0-7.62h1.53v1.52h-1.53Zm-13.71 9.14h13.71V32H15.24Zm10.67-4.57h1.52v1.53h-1.52Zm0-3.05h1.52v1.53h-1.52Zm-6.1 4.58h6.1v1.52h-6.1Zm-1.52-1.53h1.52v1.53h-1.52Z\"/><path fill=\"currentColor\" d=\"M18.29 15.24v1.52h1.52v9.14h1.53v-4.57h7.61v-1.52h-7.61v-6.1h-1.53v1.53zm0-3.05h1.52v1.52h-1.52ZM3.05 13.71h15.24v1.53H3.05Zm15.24 15.24v-1.52H3.05v1.52h10.67v1.52h1.52v-1.52zM7.62 0h6.1v1.52h-6.1Zm10.67 18.28h-1.53v-1.52H4.57v1.52H3.05v6.1h1.52v1.52h12.19v-1.52h1.53Zm-12.19 0h1.52v1.53H6.1Zm9.14 4.57h-1.52v1.53h-6.1v-1.53H6.1v-1.52h1.52v1.52h6.1v-1.52h1.52Zm0-3.04h-1.52v-1.53h1.52Zm3.05-7.62v-1.53h-3.05V1.52h-1.52v9.14h-6.1V1.52H6.1v9.14H3.05v1.53zM1.53 25.9h1.52v1.53H1.53Zm0-13.71h1.52v1.52H1.53Zm0 4.57h1.52v-1.52H1.53v-1.53H0V25.9h1.53z\"/>";
  ICONS.pnlSpec = "<path fill=\"currentColor\" d=\"M27.432 4.575h1.52v25.9h-1.52Zm-1.53-1.53h1.53v1.53h-1.53Zm-1.52-1.52h1.52v1.52h-1.52Zm1.518 6.09h-1.52V6.1h-1.52V4.575h-1.53v-1.53H3.052V32H25.9Zm-1.52 22.86H4.572v-25.9h13.71v6.09h6.1ZM4.572-.005h19.81v1.53H4.572Z\"/><path fill=\"currentColor\" d=\"M7.622 25.905h13.71v1.52H7.622Zm0-6.1h13.71v1.53H7.622Zm0-6.09h13.71v1.52H7.622Zm0-6.1h6.09v1.53h-6.09Z\"/>";

  // The arrow that folds the panel column, drawn here on the same pixels.
  ICONS['pg-fold'] = '<path fill="currentColor" d="M10 5h4v4h-4zM14 9h4v4h-4zM18 13h4v6h-4zM14 19h4v4h-4zM10 23h4v4h-4z"/>';

  var ICON_GRID = { run: 24 };

  var MENUS = [];
  var repaint = function () {};

  /* ---------------- the window ---------------- */

  Playground.mount({
    id: 'studio',
    name: 'Dither Shadow Studio',
    // Dithered shadows are drawn in whole pixels, so the window is too.
    style: 'pixel',
    // The names this tool has always used, so arrangements survive the move.
    storage: {
      pairing: 'dither-shadow-studio/pairing',
      shell: 'ds-shell',
      drawer: 'ds-drawer-h'
    },
    icons: ICONS,
    iconGrid: ICON_GRID,
    intro: { html: [
      "<div class=\"chooser\" id=\"chooser\">",
      "  <div class=\"chooser-inner\">",
      "    <h1>Dither Shadow Studio</h1>",
      "    <p class=\"lede\">",
      "      There are two ways to put a dithered shadow on a page, and the choice",
      "      shapes everything after it &mdash; what you export, what the page has to",
      "      load, and whether a shadow can animate. Pick one to start.",
      "    </p>",
      "    <div class=\"choices\">",
      "      <button class=\"choice\" data-mode=\"baked\" data-dither-shadow>",
      "        <span class=\"choice-tag\">Option one</span>",
      "        <h2><span class=\"choice-ico\" data-ico=\"bread\"></span>Baked CSS</h2>",
      "        <p>",
      "          Each shadow is drawn once and carried as a PNG inside the stylesheet.",
      "          Paste the CSS in and it works.",
      "        </p>",
      "        <ul>",
      "          <li>No JavaScript on the page</li>",
      "          <li>Each shadow is locked to one element size</li>",
      "          <li>Hover and press can step through real frames</li>",
      "          <li>Around 7&ndash;10&nbsp;kB per shadow; a 5-frame",
      "              transition nearer 45&nbsp;kB</li>",
      "        </ul>",
      "        <span class=\"choice-go\">Best for fixed-size components and static sites &rarr;</span>",
      "      </button>",
      "      <button class=\"choice\" data-mode=\"runtime\" data-dither-shadow>",
      "        <span class=\"choice-tag\">Option two</span>",
      "        <h2><span class=\"choice-ico\" data-ico=\"run\"></span>Runtime CSS</h2>",
      "        <p>",
      "          The stylesheet carries only custom properties. A small script reads",
      "          them and redraws the shadow whenever the element changes size.",
      "        </p>",
      "        <ul>",
      "          <li>A few hundred bytes of CSS</li>",
      "          <li>Fits any element size, and follows it</li>",
      "          <li>States swap on contact; stepped transitions need baked CSS</li>",
      "          <li>Needs <code>dither-shadow.js</code> on the page</li>",
      "        </ul>",
      "        <span class=\"choice-go\">Best for apps and fluid layouts &rarr;</span>",
      "      </button>",
      "    </div>",
      "    <p class=\"chooser-foot shape-light\">",
      "      You can switch later. Your specs come with you.",
      "      <span class=\"chooser-meta\">",
      "        This page's own shadows: <b id=\"site-algo\">—</b> &middot; pixel 1 &middot;",
      "        strength 0.5. Reload for a different one.",
      "      </span>",
      "      <span class=\"chooser-meta\">",
      "        Icons are Streamline <b>Pixel Mono &ndash; Free</b> (CC BY 4.0) and",
      "        <b>pixelarticons</b> (MIT). Preview imagery is generated and",
      "        dithered in the page.",
      "      </span>",
      "    </p>",
      "  </div>",
      "</div>"
    ].join('\n') },
    badge: [
      "<div class=\"mode-badge\">",
      "  <span class=\"dot\"></span>",
      "  <span id=\"mode-name\"></span>",
      "  <button id=\"change-mode\">change</button>",
      "</div>"
    ].join('\n'),
    tabs: true,
    controlbar: [
      "<span class=\"cb-name\" id=\"cb-name\"></span>",
      "<span class=\"cb-sep\"></span>",
      "<label class=\"cb-lbl\" for=\"selector\">sel</label>",
      "<input class=\"text cb-sel\" id=\"selector\" spellcheck=\"false\" autocomplete=\"off\">",
      "<span class=\"cb-sep\"></span>",
      "<label class=\"cb-lbl\" id=\"size-label\" for=\"w\">size</label>",
      "<div class=\"size-row\">",
      "  <input type=\"number\" id=\"w\" min=\"16\" max=\"1200\" step=\"1\" aria-label=\"Width in pixels\">",
      "  <input type=\"number\" id=\"h\" min=\"16\" max=\"1200\" step=\"1\" aria-label=\"Height in pixels\">",
      "  <input type=\"number\" id=\"radius\" min=\"0\" max=\"400\" step=\"1\" aria-label=\"Corner radius in pixels\">",
      "</div>",
      "<span class=\"cb-sep\"></span>",
      "<div class=\"seg\" id=\"type-seg\">",
      "  <button data-dstype=\"outset\" aria-pressed=\"true\">outset</button>",
      "  <button data-dstype=\"inset\">inset</button>",
      "</div>",
      "<span class=\"cb-sep\"></span>",
      "<label class=\"cb-lbl\" for=\"shape\">as</label>",
      "<select id=\"shape\" class=\"cb-shape\"></select>",
      "<span class=\"cb-spacer\"></span>",
      "<span class=\"cb-hint\" id=\"size-hint\"></span>"
    ].join('\n'),
    rail: [
      "<div class=\"rail-head\">state</div>",
      "<div class=\"states\" id=\"states\"></div>"
    ].join('\n'),
    canvas: {
      stage: [
      "<div id=\"host\" data-dither-shadow></div>"
    ].join('\n'),
      html: [
      "<div class=\"board\" id=\"board\" hidden></div>",
      "<div class=\"motion\" id=\"motion\" hidden></div>"
    ].join('\n'),
      float: [
      "<div class=\"seg\" id=\"view-seg\">",
      "  <button data-view=\"spec\" aria-pressed=\"true\">this spec</button>",
      "  <button data-view=\"theme\">all components</button>",
      "  <button data-view=\"motion\" id=\"view-motion\">runtime motion</button>",
      "</div>",
      "<div class=\"seg\" id=\"pin-seg\"></div>"
    ].join('\n')
    },
    drawer: {
      title: 'Export',
      menuLabel: 'Export Drawer',
      icon: 'download',
      head: [
      "<div class=\"seg\" id=\"scope-seg\">",
      "  <button data-scope=\"all\" aria-pressed=\"true\">all specs</button>",
      "  <button data-scope=\"one\">this spec</button>",
      "</div>",
      "<span class=\"meta\" id=\"size-meta\"></span>",
      "<span class=\"cb-spacer\"></span>",
      "<div class=\"btn-row\">",
      "  <button class=\"btn\" id=\"save-json\">Save specs</button>",
      "  <button class=\"btn\" id=\"load-json\">Load specs</button>",
      "  <button class=\"btn\" id=\"download\">Download CSS</button>",
      "  <button class=\"btn btn--primary\" id=\"copy\">Copy CSS</button>",
      "</div>"
    ].join('\n'),
      body: [
      "        <pre class=\"out\" id=\"out\"></pre>",
      "        <p class=\"note\" id=\"mode-note\"></p>",
      "<input type=\"file\" id=\"file\" accept=\"application/json,.json\" hidden>"
    ].join('\n')
    },
    panels: [
      { id: 'pg-character',  icon: 'pnlCharacter',      name: 'Character',
        note: 'the material &mdash; shared across a set',
        html: [
      "<div id=\"settings-character\"></div>"
    ].join('\n') },
      { id: 'pg-elevation',  icon: 'pnlElevation', name: 'Elevation',
        note: 'how high it floats &mdash; per component',
        html: [
      "<div id=\"settings-elevation\"></div>"
    ].join('\n') },
      { id: 'pg-transition', icon: 'pnlTransition',    name: 'Transition',
        html: [
      "<p class=\"hint\" id=\"state-hint\"></p>",
      "<div id=\"state-anim\"></div>"
    ].join('\n') },
      { id: 'pg-apply',      icon: 'pnlApply',       name: 'Apply to components', short: 'Apply',
        noteId: 'master-src',
        html: [
      "<p class=\"hint\" style=\"margin:0 0 12px\">",
      "  Push this spec's shadow onto the others. <b>Character</b> is the",
      "  material &mdash; algorithm, pixel, levels, gamma, colour,",
      "  outset/inset. <b>Elevation</b> is how high the thing floats",
      "  &mdash; offset, blur, spread, strength.",
      "</p>",
      "<div class=\"row-label\">",
      "  <span class=\"mini-label\">Push</span>",
      "  <div class=\"seg\" id=\"master-what\">",
      "    <button data-what=\"character\" aria-pressed=\"true\">character</button>",
      "    <button data-what=\"elevation\">elevation</button>",
      "    <button data-what=\"both\">both</button>",
      "  </div>",
      "</div>",
      "<div class=\"states\" style=\"margin-bottom:12px\">",
      "  <button class=\"chip\" id=\"master-states\" data-on=\"false\"",
      "          aria-pressed=\"false\" type=\"button\">+ copy states too</button>",
      "</div>",
      "<label class=\"mini-label\">Onto</label>",
      "<div class=\"states\" id=\"master-targets\"></div>",
      "<div class=\"sep\"></div>",
      "<div class=\"btn-row\">",
      "  <button class=\"btn\" id=\"master-all\">All</button>",
      "  <button class=\"btn\" id=\"master-none\">None</button>",
      "  <button class=\"btn btn--primary\" id=\"master-apply\">Apply</button>",
      "  <button class=\"btn\" id=\"master-undo\" hidden>Undo</button>",
      "</div>"
    ].join('\n') },
      { id: 'pg-spec',       icon: 'pnlSpec',       name: 'Spec',
        noteId: 'spec-count',
        html: [
      "<div class=\"btn-row\">",
      "  <button class=\"btn\" id=\"dup\">Duplicate</button>",
      "  <button class=\"btn btn--danger\" id=\"del\">Delete</button>",
      "</div>"
    ].join('\n') }
    ],
    status: [
      "<span id=\"st-spec\"></span>",
      "<span class=\"st-sep\"></span>",
      "<span id=\"st-size\"></span>",
      "<span class=\"cb-spacer\"></span>",
      "<span id=\"st-sel\"></span>"
    ].join('\n'),
    menus: function () { return MENUS; },
    start: app,
    onPairing: function () { repaint(); }
  });


  /* ---------------- the tool ----------------
     Everything below runs once, from Playground's start(), with the
     window's regions already in the document. */

  function app(api) {
    var icon = api.icon;
    var toast = api.toast;
    var segment = api.segment;
    var setSeg = api.setSeg;
    var offerFile = api.offerFile;
    function byId(x) { return document.getElementById(x); }

    var STORE = 'dither-shadow-studio/v1';
    var MODE_STORE = 'dither-shadow-studio/mode';

    var PRESETS = [
      { selector: '.card',   shape: 'card',   w: 292, h: 168, radius: 0 , offsetX: 0, offsetY: 14,
        blur: 38, spread: 0, pixel: 3, strength: 0.35, levels: 2, gamma: 2,
        algorithm: 'atkinson', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.media',  shape: 'media',  w: 268, h: 210, radius: 0 , offsetX: 0, offsetY: 16,
        blur: 42, spread: 0, pixel: 3, strength: 0.4, levels: 2, gamma: 2,
        algorithm: 'atkinson', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.dialog', shape: 'dialog', w: 336, h: 206, radius: 0 , offsetX: 0, offsetY: 24,
        blur: 60, spread: 0, pixel: 4, strength: 0.45, levels: 2, gamma: 2,
        algorithm: 'atkinson', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.row',    shape: 'row',    w: 300, h: 64,  radius: 0 ,  offsetX: 0, offsetY: 8,
        blur: 20, spread: 0, pixel: 2, strength: 0.32, levels: 2, gamma: 2,
        algorithm: 'bayer8', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.btn',    shape: 'button', w: 118, h: 36,  radius: 0 ,  offsetX: 0, offsetY: 5,
        blur: 12, spread: 0, pixel: 2, strength: 0.4,  levels: 2, gamma: 2,
        algorithm: 'atkinson', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.input',  shape: 'input',  w: 258, h: 38,  radius: 0 ,  offsetX: 0, offsetY: 3,
        blur: 8,  spread: 0, pixel: 2, strength: 0.3,  levels: 2, gamma: 2,
        algorithm: 'bayer8', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.toolbar', shape: 'toolbar', w: 246, h: 40, radius: 0 , offsetX: 0, offsetY: 10,
        blur: 24, spread: 0, pixel: 2, strength: 0.35, levels: 2, gamma: 2,
        algorithm: 'atkinson', color: '#000000', colorMode: 'auto', type: 'outset' },
      { selector: '.tile',   shape: 'tile',   w: 140, h: 140, radius: 0 , offsetX: 0, offsetY: 18,
        blur: 44, spread: 0, pixel: 5, strength: 0.55, levels: 2, gamma: 2,
        algorithm: 'floyd', color: '#000000', colorMode: 'auto', type: 'outset' }
    ];


    /* ---------------- 1-bit imagery ----------------
       Procedural sources, run through the same Atkinson diffusion the
       shadows use. Ink is opaque black on transparent; dark mode inverts
       it in CSS, so one bitmap serves both themes. */

    var imgCache = Object.create(null);

    function sourceLuma(kind, x, y, w, h) {
      var u = x / w, v = y / h;
      // One-bit output has no midtones of its own — the dither makes them out
      // of coverage — so these sources stay in a compressed range. Push a
      // region to 0 and it turns into a solid black blob instead of texture.
      if (kind === 'sphere') {
        var R = Math.min(w, h) * 0.40;
        var cx = w * 0.5, cy = h * 0.46;
        var dx = x - cx, dy = y - cy;
        var d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          var nz = Math.sqrt(R * R - d2) / R;
          var nx = dx / R, ny = dy / R;
          var diff = Math.max(0, nx * -0.45 + ny * -0.55 + nz * 0.70);
          return 0.20 + 0.78 * Math.pow(diff, 0.70);
        }
        // ground plane with a contact shadow under the ball
        var base = 1.0 - 0.16 * v;
        var gx = (x - cx) / (R * 1.9);
        var gy = (y - (cy + R * 0.98)) / (R * 0.32);
        var g = Math.max(0, 1 - (gx * gx + gy * gy));
        return Math.max(0.14, base - 0.58 * g);
      }
      if (kind === 'dunes') {
        var L = 1.0 - 0.17 * v;
        for (var k = 0; k < 4; k++) {
          var amp = 0.040 + k * 0.016;
          var hz  = 0.40 + k * 0.132;
          var ridge = hz + amp * Math.sin(u * (5.0 + k * 2.3) + k * 2.1)
                         + amp * 0.5 * Math.sin(u * (11.0 + k * 3.0) + k);
          if (v > ridge) L -= 0.105;
        }
        return Math.max(0.08, Math.min(1, L));
      }
      // rings
      var rx = (x - w * 0.5) / (Math.min(w, h) * 0.5);
      var ry = (y - h * 0.5) / (Math.min(w, h) * 0.5);
      var r = Math.sqrt(rx * rx + ry * ry);
      var wave = 0.5 + 0.5 * Math.sin(r * 9.5 - 1.0);
      var vign = Math.max(0, 1 - r * 0.52);
      return Math.max(0, Math.min(1, 0.28 + 0.64 * wave * vign));
    }

    function ditherImageURL(kind, w, h) {
      var key = kind + '|' + w + '|' + h;
      if (imgCache[key]) return imgCache[key];

      var n = w * h;
      var err = new Float32Array(n);
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) err[y * w + x] = sourceLuma(kind, x, y, w, h);
      }

      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(w, h);
      var data = img.data;

      // Atkinson: one eighth of the error to each of six neighbours.
      var TAPS = [[1,0],[2,0],[-1,1],[0,1],[1,1],[0,2]];
      for (var yy = 0; yy < h; yy++) {
        for (var xx = 0; xx < w; xx++) {
          var i = yy * w + xx;
          var val = err[i];
          var q = val > 0.5 ? 1 : 0;
          if (!q) { var o = i * 4; data[o] = data[o+1] = data[o+2] = 0; data[o+3] = 255; }
          var e = (val - q) / 8;
          if (e === 0) continue;
          for (var t = 0; t < 6; t++) {
            var nx2 = xx + TAPS[t][0], ny2 = yy + TAPS[t][1];
            if (nx2 < 0 || nx2 >= w || ny2 < 0 || ny2 >= h) continue;
            err[ny2 * w + nx2] += e;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      var url = c.toDataURL('image/png');
      imgCache[key] = url;
      return url;
    }

    function bitmap(kind, w, h, cls) {
      return '<img class="cmp-img ' + (cls || '') + '" alt="" width="' + w +
             '" height="' + h + '" src="' + ditherImageURL(kind, w, h) + '">';
    }

    /* ---------------- component shapes ----------------
       `render(spec)` returns the inner markup. The box itself is sized and
       rounded from the spec, so content is built to flex inside it.

       Each type carries several examples and picks one from a hash of the
       selector: deterministic, so a spec keeps its example across reloads,
       but two specs of the same type do not show the same thing twice. */

    function variant(s, list) {
      var str = String(s.selector || ''), h = 0;
      for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
      return list[h % list.length];
    }

    function card(ico, title, tag, body, fill, foot, action, actionIcon) {
      return '<div class="cmp-pad">' +
        '<div class="cmp-row">' + icon(ico, 15) + '<h4>' + title + '</h4>' +
        (tag ? '<span class="cmp-tag">' + tag + '</span>' : '') + '</div>' +
        '<p>' + body + '</p>' +
        '<div class="cmp-meter"><i style="width:' + fill + '"></i></div>' +
        '<div class="cmp-foot"><span class="cmp-dim">' + foot + '</span>' +
        '<span class="cmp-chip">' + icon(actionIcon, 11) + action + '</span></div></div>';
    }

    function dialog(ico, title, body, items, cancel, confirm, confirmIcon) {
      return '<div class="cmp-pad">' +
        '<div class="cmp-row">' + icon(ico, 15) + '<h4>' + title + '</h4></div>' +
        '<p>' + body + '</p>' +
        '<ul class="cmp-list">' + items.map(function (t) {
          return '<li>' + icon('floppy', 10) + t + '</li>';
        }).join('') + '</ul>' +
        '<div class="cmp-foot cmp-foot--end">' +
        '<span class="cmp-chip">' + cancel + '</span>' +
        '<span class="cmp-chip cmp-chip--solid">' + icon(confirmIcon, 11) + confirm +
        '</span></div></div>';
    }

    var SHAPES = {
      card: { label: 'card', render: function (s) {
        return variant(s, [
          function () { return card('harddisk', 'Storage', 'APFS',
            'Local volume, encrypted. Last snapshot 14 minutes ago.',
            '41%', '412 GB of 1 TB', 'Manage', 'cog'); },
          function () { return card('database', 'Backups', 'Nightly',
            'Seven daily snapshots kept, then one a week for a month.',
            '64%', '19 of 30 retained', 'Restore', 'download'); },
          function () { return card('lock', 'Certificates', 'Auto',
            'Renewed by the agent. Two domains expire within the month.',
            '82%', '9 of 11 current', 'Review', 'eye'); }
        ])();
      }},

      media: { label: 'media card', render: function (s) {
        var w = Math.max(40, s.w - 2);
        var h = Math.max(30, Math.round(s.h * 0.56));
        var v = variant(s, [
          ['dunes',  'image',    'Ridgeline'],
          ['sphere', 'eye',      'Study, one light'],
          ['rings',  'calendar', 'Interference']
        ]);
        return bitmap(v[0], w, h, 'cmp-img--top') +
          '<div class="cmp-pad cmp-pad--tight">' +
            '<div class="cmp-row">' + icon(v[1], 14) + '<h4>' + v[2] + '</h4></div>' +
            '<p class="cmp-dim">Atkinson · 1-bit · ' + w + '×' + h + '</p></div>';
      }},

      dialog: { label: 'dialog', render: function (s) {
        return variant(s, [
          function () { return dialog('alert', 'Discard changes?',
            'Three files have unsaved edits. This cannot be undone.',
            ['dither-shadow.js', 'studio.html', 'README.md'],
            'Keep editing', 'Discard', 'bin'); },
          function () { return dialog('bin', 'Delete this branch?',
            'The branch is merged. Its history stays on main.',
            ['feat/inset-shadows', '14 commits', 'merged 2h ago'],
            'Cancel', 'Delete', 'bin'); }
        ])();
      }},

      row: { label: 'list row', render: function (s) {
        var a = Math.max(24, Math.min(44, s.h - 18));
        var v = variant(s, [
          ['sphere', 'Nadia Osei',   'Reviewed 4 files · 2h ago'],
          ['rings',  'Tomas Bergh',  'Opened a pull request · 20m'],
          ['dunes',  'Priya Raman',  'Approved with comments · 1d']
        ]);
        return '<div class="cmp-rowline">' + bitmap(v[0], a, a, 'cmp-avatar') +
          '<div class="cmp-rowtext"><b>' + v[1] + '</b>' +
          '<span class="cmp-dim">' + v[2] + '</span></div>' +
          '<span class="cmp-rowend">' + icon('next', 14) + '</span></div>';
      }},

      button: { label: 'button', render: function (s) {
        var v = variant(s, [['download', 'Deploy'], ['floppy', 'Save'],
                            ['bin', 'Delete'], ['check', 'Approve']]);
        return '<div class="cmp-center">' + icon(v[0], 13) + v[1] + '</div>';
      }},

      input: { label: 'input', render: function (s) {
        var v = variant(s, [
          ['search',   'zed-industries/zed', '⌘K'],
          ['user',     'nadia@example.com',  '↵'],
          ['calendar', '28 November 2026',   '▾']
        ]);
        return '<div class="cmp-lead">' + icon(v[0], 13) +
          '<span>' + v[1] + '</span><kbd>' + v[2] + '</kbd></div>';
      }},

      toolbar: { label: 'toolbar', render: function (s) {
        var v = variant(s, [
          [['eye', 'preview'], ['filter', 'filter'], ['folder', 'files']],
          [['folder', 'files'], ['search', 'search'], ['cog', 'settings']]
        ]);
        return '<div class="cmp-bar">' + v.map(function (b) {
          return '<span>' + icon(b[0], 12) + b[1] + '</span>';
        }).join('') + '</div>';
      }},

      pill: { label: 'pill', render: function (s) {
        var v = variant(s, [['check', 'passing'], ['lock', 'locked'],
                            ['bell', '12 new'], ['alert', 'stale']]);
        return '<div class="cmp-center">' + icon(v[0], 11) + v[1] + '</div>';
      }},

      tile: { label: 'image tile', cls: 'cmp-tile', render: function (s) {
        var kind = variant(s, ['rings', 'sphere', 'dunes']);
        return bitmap(kind, Math.max(32, s.w), Math.max(32, s.h), 'cmp-img--fill');
      }},

      panel: { label: 'plain panel', render: function () { return ''; } }
    };

    /* A spec saved before shapes existed has none, and defaulting every one
       of them to `card` is why a whole board could come back as Storage. The
       selector almost always says what the thing is, so read it. */
    var SHAPE_HINTS = [
      [/dialog|modal|sheet|popover|alert/, 'dialog'],
      [/toolbar|tabs|segment|nav\b/,       'toolbar'],
      [/media|photo|cover|figure|thumb/,   'media'],
      [/tile|avatar|swatch|square/,        'tile'],
      [/row|item|entry|result/,            'row'],
      [/pill|badge|tag|chip|label|status/, 'pill'],
      [/btn|button|cta|action/,            'button'],
      [/input|field|search|select|combo/,  'input'],
      [/panel|well|surface|sheet/,         'panel'],
      [/card|box|note|widget/,             'card']
    ];

    function inferShape(selector) {
      var t = String(selector || '').toLowerCase();
      for (var i = 0; i < SHAPE_HINTS.length; i++) {
        if (SHAPE_HINTS[i][0].test(t)) return SHAPE_HINTS[i][1];
      }
      return 'card';
    }

    var ALGOS = [
      ['atkinson', 'atkinson — sparse, open'],
      ['floyd',    'floyd–steinberg — dense'],
      ['bayer4',   'bayer4 — crosshatch'],
      ['bayer8',   'bayer8 — fine crosshatch'],
      ['blue',     'blue — even grain'],
      ['white',    'white — random grain'],
      ['lines',    'lines — angled, thicken with depth'],
      ['halftone', 'halftone — dots, grow with depth']
    ];
    var SCREENS = { lines: true, halftone: true };

    /* Grouped the way the library groups them: character is the material,
       elevation is how high the thing floats. */
    /* `label` is the CSS custom property, shown as-is because it is what you
       type in your own stylesheet. `name` is for the accessibility tree,
       where "dash dash d s offset y" is not a name. */
    function usesScreen(s) { return !!SCREENS[s.algorithm]; }

    var SETTINGS = [
      { type: 'choice', group: 'character', id: 'algorithm', label: 'Algorithm', inputId: 'algorithm',
        options: ALGOS.map(function (a) { return { value: a[0], label: a[1] }; }) },
      { type: 'slider', group: 'character', id: 'pixel',    label: '--ds-pixel',    name: 'Pixel size',        min: 1,   max: 12,  step: 1,    unit: 'px' },
      { type: 'slider', group: 'character', id: 'levels',   label: '--ds-levels',   name: 'Levels',            min: 2,   max: 8,   step: 1,    unit: ''   },
      { type: 'slider', group: 'character', id: 'gamma',    label: '--ds-gamma',    name: 'Gamma',             min: 1,   max: 4,   step: 0.1,  unit: ''   },
      // Only the two screens use these; the rows hide for the other algorithms.
      { type: 'slider', group: 'character', id: 'screen',   label: '--ds-screen',   name: 'Screen spacing',    min: 2,   max: 24,  step: 1,    unit: 'cells', when: usesScreen },
      { type: 'slider', group: 'character', id: 'angle',    label: '--ds-angle',    name: 'Screen angle',      min: 0,   max: 180, step: 1,    unit: '°', when: usesScreen },
      { type: 'slider', group: 'elevation', id: 'offsetY',  label: '--ds-offset-y', name: 'Vertical offset',   min: -40, max: 80,  step: 1,    unit: 'px' },
      { type: 'slider', group: 'elevation', id: 'offsetX',  label: '--ds-offset-x', name: 'Horizontal offset', min: -60, max: 60,  step: 1,    unit: 'px' },
      { type: 'slider', group: 'elevation', id: 'blur',     label: '--ds-blur',     name: 'Blur',              min: 2,   max: 120, step: 1,    unit: 'px' },
      { type: 'slider', group: 'elevation', id: 'spread',   label: '--ds-spread',   name: 'Spread',            min: -40, max: 40,  step: 1,    unit: 'px' },
      { type: 'slider', group: 'elevation', id: 'strength', label: '--ds-strength', name: 'Strength',          min: 0,   max: 1,   step: 0.01, unit: ''   },
      { type: 'color', group: 'character', id: 'color', label: 'Color', name: 'Custom shadow colour',
        inputId: 'color', auto: 'follow theme', own: 'custom',
        shown: function () { return api.pairing().ink; },
        custom: function () { return editTarget().color; } }
    ];

    var SCREEN_DEFAULTS = { screen: 6, angle: 45 };

    /* ---------------- interaction states ----------------
       A spec's own fields are the rest state. `spec.states[key]` holds a full
       set of shadow parameters for each state that is switched on; absent
       means off. Size, selector and shape are shared, and so is `type`: the
       outset and inset paths paint through different CSS properties, and a
       plain stylesheet cannot switch between them on hover. */

    var STATE_KEYS = ['hover', 'active', 'focus', 'disabled'];
    var SHADOW_FIELDS = ['offsetX', 'offsetY', 'blur', 'spread', 'pixel',
                         'strength', 'levels', 'gamma', 'screen', 'angle',
                         'algorithm', 'color', 'colorMode'];

    // How each state is reached in the live preview, and in exported CSS.
    var LIVE_SEL = { hover: ':hover', active: ':active',
                     focus: ':focus-visible', disabled: '[data-disabled]' };

    /* ---------------- stepped transitions ----------------
       Cross-fading two dithers is the obvious move and the wrong one: both
       layers sit at partial opacity, so for the whole transition no dot is
       fully opaque and you see the union of both patterns. Measured on a
       button, opaque coverage goes from 16% to 0% and ink from 16% to 36%.

       So the shadow steps through real frames instead. Each frame is its own
       bake of interpolated parameters, so every one is a true 1-bit image.
       They are stacked into one sprite and driven by
       `transition: background-position ... steps(n)`, which lands exactly on
       frame boundaries and — being a transition, not an animation — reverses
       on its own when the pointer leaves.

       Every frame has to share one box, so the sprite is composited at the
       union of the frames' extents rather than at each frame's own. */

    var LERP_SMOOTH = ['offsetX', 'offsetY', 'blur', 'spread', 'strength', 'gamma', 'angle'];
    var LERP_ROUND  = ['pixel', 'levels', 'screen'];
    var LERP_STEP   = ['algorithm', 'color', 'colorMode', 'type'];

    function lerpParams(a, b, t) {
      var out = {}, k;
      for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
      LERP_SMOOTH.forEach(function (f) { out[f] = a[f] + (b[f] - a[f]) * t; });
      LERP_ROUND.forEach(function (f) { out[f] = Math.round(a[f] + (b[f] - a[f]) * t); });
      // Nothing sensible sits between two algorithms, so these switch over.
      LERP_STEP.forEach(function (f) { out[f] = t < 0.5 ? a[f] : b[f]; });
      return out;
    }

    // Only one state per spec can animate: the sprite is the element's base
    // background, and an element has one of those.
    function animatedState(spec) {
      var found = null;
      STATE_KEYS.forEach(function (k) {
        var st = spec.states && spec.states[k];
        if (!found && st && (st.frames || 1) > 1) found = k;
      });
      return found;
    }

    /* Dragging a slider asks for a new sprite on every step, so two things
       matter: the cache cannot grow without end, and a half-built sprite
       must not drop the preview back to the un-animated rules — that reads
       as the shadow snapping to a different box mid-drag. `recent` keeps the
       last sprite built for each spec and state to show in the meantime. */
    var SPRITE_CACHE_MAX = 24;
    var sprites = new Map();
    var recent = new Map();
    var spritePending = new Set();

    function cacheSprite(key, slot, sp) {
      sprites.set(key, sp);
      recent.set(slot, sp);
      if (sprites.size > SPRITE_CACHE_MAX) {
        // Map iterates in insertion order, so the first key is the oldest.
        sprites.delete(sprites.keys().next().value);
      }
    }

    function shadowSig(p) {
      return SHADOW_FIELDS.map(function (f) { return p[f]; }).join(',') +
             ',' + specColor(p);
    }

    function spriteKey(spec, state) {
      return [spec.w, spec.h, spec.radius, spec.type,
              spec.states[state].frames, spec.states[state].ms,
              shadowSig(spec), shadowSig(stateParams(spec, state))].join('|');
    }

    /* Returns the built sprite, or null while it is being built. Compositing
       needs the frames decoded, which is async, so the first render after a
       change falls back to the plain two-image rules and the build triggers
       another render when it lands. */
    function spriteFor(spec, state) {
      if (!state) return null;
      var key = spriteKey(spec, state);
      var slot = spec.selector + '|' + state;
      if (sprites.has(key)) {
        var hit = sprites.get(key);
        // Touch it so a sprite in active use is not the one evicted.
        sprites.delete(key);
        sprites.set(key, hit);
        return hit;
      }
      if (spritePending.has(key)) return recent.get(slot) || null;
      spritePending.add(key);

      var frames = Math.max(2, Math.min(8, spec.states[state].frames || 1));
      var from = stateParams(spec, 'rest');
      var to = stateParams(spec, state);

      var baked = [];
      for (var i = 0; i < frames; i++) {
        var t = i / (frames - 1);
        var par = i === 0 ? from : (i === frames - 1 ? to : lerpParams(from, to, t));
        var b = DitherShadow.bake(bakeSpec(par));
        if (!b) { spritePending.delete(key); return null; }
        baked.push(b);
      }

      // One box for every frame: the largest reach on each side.
      var pad = { top: 0, right: 0, bottom: 0, left: 0 };
      baked.forEach(function (b) {
        pad.top = Math.max(pad.top, -b.insets.top);
        pad.right = Math.max(pad.right, -b.insets.right);
        pad.bottom = Math.max(pad.bottom, -b.insets.bottom);
        pad.left = Math.max(pad.left, -b.insets.left);
      });
      var W = spec.w + pad.left + pad.right;
      var H = spec.h + pad.top + pad.bottom;

      Promise.all(baked.map(function (b) {
        var img = new Image();
        img.src = b.url;
        return img.decode().then(function () { return img; });
      })).then(function (imgs) {
        var c = document.createElement('canvas');
        c.width = W;
        c.height = H * frames;
        var x = c.getContext('2d');
        x.imageSmoothingEnabled = false;
        imgs.forEach(function (img, i) {
          // Each frame is placed by its own insets inside the shared box.
          var dx = pad.left - (-baked[i].insets.left);
          var dy = pad.top - (-baked[i].insets.top);
          x.drawImage(img, dx, i * H + dy, baked[i].width, baked[i].height);
        });
        cacheSprite(key, slot, {
          url: c.toDataURL('image/png'),
          frames: frames,
          insets: { top: -pad.top, right: -pad.right, bottom: -pad.bottom, left: -pad.left },
          width: W, height: H
        });
        spritePending.delete(key);
        commit();
      }, function () { spritePending.delete(key); });

      return recent.get(slot) || null;
    }

    function stateFrames(spec, k) {
      var st = spec.states && spec.states[k];
      return Math.max(1, Math.min(8, (st && st.frames) || 1));
    }

    function stateMs(spec, k) {
      var st = spec.states && spec.states[k];
      return Math.max(40, Math.min(1200, (st && st.ms) || 160));
    }

    /* The sprite is driven by background-position, so a step lands exactly on
       a frame edge. `steps(n - 1)` holds each of the n frames for an equal
       slice; the last one arrives as the transition completes. Because this
       is a transition and not an animation, leaving the state walks the same
       frames backwards with no second rule. */
    function spriteDecls(sp, ms) {
      return '  background-image: url("' + sp.url + '");\n' +
             '  background-size: 100% ' + (sp.frames * 100) + '%;\n' +
             '  background-position: 0 0;\n' +
             '  background-repeat: no-repeat;\n' +
             '  image-rendering: pixelated;\n' +
             '  transition: background-position ' + ms + 'ms steps(' +
             (sp.frames - 1) + ');\n';
    }

    function insetDecl(i) {
      return '  inset: ' + i.top + 'px ' + i.right + 'px ' +
             i.bottom + 'px ' + i.left + 'px;\n';
    }

    function enabledStates(spec) {
      return STATE_KEYS.filter(function (k) { return spec.states && spec.states[k]; });
    }

    function stateParams(spec, state) {
      if (state === 'rest' || !spec.states || !spec.states[state]) return spec;
      var out = {}, k;
      for (k in spec) if (Object.prototype.hasOwnProperty.call(spec, k)) out[k] = spec[k];
      SHADOW_FIELDS.forEach(function (f) {
        if (f in spec.states[state]) out[f] = spec.states[state][f];
      });
      return out;
    }

    /* Each state is a variation of the one it grows out of: hover of rest,
       press of hover (a press happens under the pointer), focus and disabled
       of rest. Press falls back to rest when hover is off. */
    var STATE_PARENT = { hover: 'rest', active: 'hover', focus: 'rest', disabled: 'rest' };

    function stateParent(spec, key) {
      var p = STATE_PARENT[key] || 'rest';
      return (p !== 'rest' && spec.states && spec.states[p]) ? p : 'rest';
    }

    // A new state copies its parent once, then nudges so the difference is
    // visible at once — an unchanged state looks broken rather than empty.
    // After that it is independent: later edits to the parent do not follow.
    function addState(spec, key) {
      spec.states = spec.states || {};
      var from = stateParams(spec, stateParent(spec, key));
      var c = {};
      SHADOW_FIELDS.forEach(function (f) { c[f] = from[f]; });
      if (key === 'hover') {
        c.offsetY = from.offsetY + 6;
        c.blur = from.blur + 12;
        c.strength = Math.min(1, +(from.strength + 0.08).toFixed(2));
      } else if (key === 'active') {
        c.offsetY = Math.max(0, Math.round(from.offsetY * 0.35));
        c.blur = Math.max(2, Math.round(from.blur * 0.45));
      } else if (key === 'focus') {
        c.spread = from.spread + 3;
        c.strength = Math.min(1, +(from.strength + 0.12).toFixed(2));
      } else if (key === 'disabled') {
        c.strength = Math.max(0, +(from.strength * 0.35).toFixed(2));
        c.blur = Math.max(2, Math.round(from.blur * 0.6));
      }
      spec.states[key] = c;
    }

    /* ---------------- state ---------------- */

    var specs = loadSpecs() || PRESETS.map(clone);
    var active = 0;
    var mode = loadMode();          // 'baked' | 'runtime' | null until chosen
    var scope = 'all';
    var view = 'spec';              // 'spec' | 'theme' | 'motion'
    var editing = 'rest';           // which state the sliders edit
    var pin = 'live';               // 'live', or a state held for inspection

    // Specs saved by older versions still load: fill in what they predate.
    function upgradeSpec(s) {
      if (!SHAPES[s.shape]) { s.shape = inferShape(s.selector); s.shapeAuto = true; }
      if (s.colorMode !== 'fixed') s.colorMode = 'auto';
      if (s.type !== 'inset') s.type = 'outset';
      [s].concat(Object.keys(s.states || {}).map(function (k) { return s.states[k]; }))
        .forEach(function (p) {
          Object.keys(SCREEN_DEFAULTS).forEach(function (f) {
            if (typeof p[f] !== 'number') p[f] = SCREEN_DEFAULTS[f];
          });
        });
      return s;
    }
    specs.forEach(upgradeSpec);

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function current() { return specs[active]; }

    // Sliders write here: the spec itself for rest, or the state's own
    // parameter set. Size, selector and shape always write to the spec.
    function editTarget() {
      var c = current();
      if (editing === 'rest') return c;
      if (!c.states || !c.states[editing]) { editing = 'rest'; return c; }
      return c.states[editing];
    }

    // localStorage is per-browser and can be unavailable or full; the tool
    // works without it, so every access is guarded.
    function saveSpecs() {
      try { localStorage.setItem(STORE, JSON.stringify(specs)); } catch (e) {}
    }
    function loadSpecs() {
      try {
        var raw = localStorage.getItem(STORE);
        if (!raw) return null;
        var v = JSON.parse(raw);
        return Array.isArray(v) && v.length ? v : null;
      } catch (e) { return null; }
    }
    function saveMode() {
      try { localStorage.setItem(MODE_STORE, mode); } catch (e) {}
    }
    function loadMode() {
      try {
        var m = localStorage.getItem(MODE_STORE);
        return (m === 'baked' || m === 'runtime') ? m : null;
      } catch (e) { return null; }
    }

    /* ---------------- baking ---------------- */

    // Always bake at 1x. The bitmap is hard-edged blocks, so on a denser screen
    // `image-rendering: pixelated` scales it up exactly, and the exported CSS
    // behaves the same whatever machine it was authored on.
    // In 'auto' the shadow is drawn in the pairing's ink, so switching to a
    // dark pairing turns a black shadow into a light one rather than leaving
    // it invisible against a dark surface. 'fixed' uses the stored colour.
    function specColor(s) {
      return s.colorMode === 'fixed' ? s.color : api.pairing().ink;
    }

    function bakeSpec(s) {
      return {
        width: s.w, height: s.h, radius: s.radius,
        offsetX: s.offsetX, offsetY: s.offsetY, blur: s.blur, spread: s.spread,
        pixel: s.pixel, strength: s.strength, levels: s.levels, gamma: s.gamma,
        screen: s.screen, angle: s.angle,
        algorithm: s.algorithm, color: specColor(s), type: s.type, dpr: 1
      };
    }

    /* ---------------- export ---------------- */

    function kb(chars) { return (chars / 1024).toFixed(1) + ' kB'; }

    /* How each state is reached in exported CSS. A div has no :disabled, so
       that one also covers the aria attribute people actually use. */
    var EXPORT_SEL = {
      hover:    function (sel) { return [sel + ':hover']; },
      active:   function (sel) { return [sel + ':active']; },
      focus:    function (sel) { return [sel + ':focus-visible']; },
      disabled: function (sel) { return [sel + ':disabled', sel + '[aria-disabled="true"]']; }
    };

    /* State rules override only what changes: the bitmap, and the box it
       sits in. The animated state is the exception — its frames are already
       in the base rule's sprite, so it only moves the window. */
    function stateCSS(spec) {
      var anim = animatedState(spec);
      var sp = anim ? spriteFor(spec, anim) : null;
      return enabledStates(spec).map(function (k) {
        var parts = EXPORT_SEL[k](spec.selector);
        var isInset = spec.type === 'inset';
        var at = isInset ? parts : parts.map(function (x) { return x + '::before'; });

        if (sp && k === anim) {
          return at.join(',\n') + ' {\n  background-position: 0 100%;\n}\n';
        }

        var b = DitherShadow.bake(bakeSpec(stateParams(spec, k)));
        if (!b) return '';
        // A plain state sitting beside an animated one has to undo the
        // sprite: one frame, parked at the top, and no stepping.
        var reset = sp ? '  background-size: 100% 100%;\n' +
                         '  background-position: 0 0;\n' +
                         '  transition: none;\n' : '';
        return at.join(',\n') + ' {\n' +
          (isInset ? '' : insetDecl(b.insets)) +
          '  background-image: url("' + b.url + '");\n' + reset + '}\n';
      }).join('');
    }

    /* Without animation this is the library's own baked output. With it,
       the base rule carries the sprite instead of a single frame, at the
       union box every frame was composited into. */
    function baseCSS(s) {
      var anim = animatedState(s);
      var sp = anim ? spriteFor(s, anim) : null;
      if (!sp) return DitherShadow.cssFor(bakeSpec(s), s.selector);
      var ms = stateMs(s, anim);
      if (s.type === 'inset') {
        return s.selector + ' {\n' + spriteDecls(sp, ms) + '}\n';
      }
      return s.selector + ' {\n  position: relative;\n}\n' +
        s.selector + '::before {\n' +
        '  content: "";\n  position: absolute;\n' +
        insetDecl(sp.insets) + spriteDecls(sp, ms) +
        '  z-index: -1;\n  pointer-events: none;\n}\n';
    }

    function bakedCSS(list) {
      var body = list.map(function (s) {
        var st = enabledStates(s);
        var anim = animatedState(s);
        var sp = anim ? spriteFor(s, anim) : null;
        return '/* ' + s.selector + ' · ' + s.w + '×' + s.h + ' · ' + s.type + ' · ' +
               s.algorithm + ' · pixel ' + s.pixel + 'px · ' + specColor(s) +
               (st.length ? ' · +' + st.join(' +') : '') +
               (sp ? ' · ' + anim + ' steps ' + sp.frames + ' frames in ' +
                     stateMs(s, anim) + 'ms' : '') + ' */\n' +
               baseCSS(s) + stateCSS(s);
      }).join('\n');

      var stepped = list.filter(function (s) { return animatedState(s) && spriteFor(s, animatedState(s)); });
      return '/* dither-shadow — baked, no runtime required.\n' +
             '   Each shadow is locked to the size noted above it; an element\n' +
             '   of a different size will stretch its shadow. */\n' +
             (stepped.length
               ? '\n/* A stepped state ships its frames as one vertical sprite and\n' +
                 '   walks them with `transition: background-position ... steps(n)`,\n' +
                 '   so every frame on screen is a real 1-bit dither rather than two\n' +
                 '   half-opaque ones laid over each other. Leaving the state runs\n' +
                 '   the same frames backwards with no extra rule. */\n'
               : '') +
             '\n' + body;
    }

    function runtimeCSS(list) {
      var withStates = list.filter(function (s) { return enabledStates(s).length; });
      var body = list.map(function (s) {
        return s.selector + ' {\n' +
          '  --ds-offset-x: ' + s.offsetX + 'px;\n' +
          '  --ds-offset-y: ' + s.offsetY + 'px;\n' +
          '  --ds-blur: ' + s.blur + 'px;\n' +
          '  --ds-spread: ' + s.spread + 'px;\n' +
          '  --ds-pixel: ' + s.pixel + 'px;\n' +
          '  --ds-strength: ' + s.strength + ';\n' +
          '  --ds-levels: ' + s.levels + ';\n' +
          '  --ds-gamma: ' + s.gamma + ';\n' +
          '  --ds-algorithm: ' + s.algorithm + ';\n' +
          (SCREENS[s.algorithm]
            ? '  --ds-screen: ' + s.screen + ';\n' + '  --ds-angle: ' + s.angle + 'deg;\n'
            : '') +
          '  --ds-color: ' + specColor(s) + ';\n' +
          '  --ds-type: ' + s.type + ';\n' +
          '}\n';
      }).join('\n');

      return '/* dither-shadow — runtime specs.\n' +
             '   Needs dither-shadow.css and dither-shadow.js. Add\n' +
             '   data-dither-shadow to the element and call DitherShadow.init().\n' +
             '   Size-independent: the shadow follows whatever the element is. */\n' +
             (withStates.length
               ? '\n/* ' + withStates.length +
                 (withStates.length === 1 ? ' spec here carries' : ' specs here carry') +
                 ' interaction states, which are left out below.\n' +
                 '   The runtime reads each element once; it does not re-bake on\n' +
                 '   hover. Switch the export to baked CSS to ship the states —\n' +
                 '   they come out as ordinary :hover / :active rules, and any\n' +
                 '   stepped transition comes with them. Stepping needs the\n' +
                 '   frames baked ahead of time, so it has no runtime form. */\n'
               : '') +
             '\n' + body;
    }

    function exportCSS() {
      var list = scope === 'all' ? specs : [current()];
      return mode === 'baked' ? bakedCSS(list) : runtimeCSS(list);
    }

    /* ---------------- master ----------------
       A spec splits in two. Character is the material the shadow is made of
       and wants to be the same everywhere, or the set looks like it came
       from different places. Elevation is how high a thing floats, and
       wants to differ — flattening a dialog to a button's elevation throws
       away the hierarchy. So they are pushed separately.

       Character also propagates into each target's states, since a hover
       shadow in a different algorithm would be incoherent. Elevation never
       does: a hover state's lift is the thing being designed. */

    var CHARACTER_FIELDS = ['algorithm', 'pixel', 'levels', 'gamma', 'screen', 'angle',
                            'color', 'colorMode', 'type'];
    var ELEVATION_FIELDS = ['offsetX', 'offsetY', 'blur', 'spread', 'strength'];

    var masterWhat = 'character';
    var masterStates = false;
    var masterTargets = null;   // Set of indices, or null meaning "all others"
    var undoSnapshot = null;

    function targetSet() {
      if (!masterTargets) {
        var all = new Set();
        specs.forEach(function (_, i) { if (i !== active) all.add(i); });
        return all;
      }
      var out = new Set();
      masterTargets.forEach(function (i) { if (i !== active && specs[i]) out.add(i); });
      return out;
    }

    function applyMaster() {
      var src = current();
      var targets = targetSet();
      if (!targets.size) { toast('Pick at least one component'); return; }

      var fields = masterWhat === 'character' ? CHARACTER_FIELDS
                 : masterWhat === 'elevation' ? ELEVATION_FIELDS
                 : CHARACTER_FIELDS.concat(ELEVATION_FIELDS);
      // Only character follows into the targets' own states.
      var intoStates = masterWhat === 'elevation' ? [] : CHARACTER_FIELDS;

      undoSnapshot = JSON.stringify(specs);

      targets.forEach(function (i) {
        var t = specs[i];
        fields.forEach(function (f) { t[f] = src[f]; });

        if (masterStates) {
          if (src.states) t.states = JSON.parse(JSON.stringify(src.states));
          else delete t.states;
        } else if (t.states) {
          Object.keys(t.states).forEach(function (k) {
            intoStates.forEach(function (f) {
              if (f in t.states[k]) t.states[k][f] = src[f];
            });
          });
        }
      });

      document.getElementById('master-undo').hidden = false;
      commit();
      toast('Pushed ' + masterWhat + ' to ' + targets.size +
            (targets.size === 1 ? ' component' : ' components'));
    }

    function undoMaster() {
      if (!undoSnapshot) return;
      specs = JSON.parse(undoSnapshot);
      undoSnapshot = null;
      if (active >= specs.length) active = specs.length - 1;
      document.getElementById('master-undo').hidden = true;
      commit();
      toast('Reverted');
    }

    function renderMaster() {
      var group = document.getElementById('pg-apply');
      group.hidden = specs.length < 2;
      document.querySelector('[data-pg="pg-apply"]').hidden = group.hidden;
      if (group.hidden) return;

      document.getElementById('master-src').textContent = 'from ' + current().selector;
      setSeg('master-what', 'data-what', masterWhat);

      var st = document.getElementById('master-states');
      st.setAttribute('data-on', masterStates ? 'true' : 'false');
      st.setAttribute('aria-pressed', masterStates ? 'true' : 'false');
      st.textContent = masterStates ? 'copy states too' : '+ copy states too';

      var box = document.getElementById('master-targets');
      var chosen = targetSet();
      box.innerHTML = '';
      specs.forEach(function (sp, i) {
        if (i === active) return;
        var b = document.createElement('button');
        b.className = 'chip';
        b.type = 'button';
        b.setAttribute('aria-pressed', chosen.has(i) ? 'true' : 'false');
        b.setAttribute('data-on', 'true');
        b.textContent = sp.selector;
        b.addEventListener('click', function () {
          var set = targetSet();
          if (set.has(i)) set.delete(i); else set.add(i);
          masterTargets = set;
          renderMaster();
        });
        box.appendChild(b);
      });
    }

    /* ---------------- rendering ---------------- */

    var tabs = document.getElementById('tabs');
    var host = document.getElementById('host');
    var out = document.getElementById('out');

    function renderTabs() {
      tabs.innerHTML = '';
      specs.forEach(function (s, i) {
        var b = document.createElement('button');
        b.className = 'tab';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', i === active ? 'true' : 'false');
        b.textContent = s.selector;
        b.addEventListener('click', function () {
          active = i;
          if (editing !== 'rest' && !(current().states && current().states[editing])) editing = 'rest';
          renderAll();
        });
        tabs.appendChild(b);
      });
      var add = document.createElement('button');
      add.className = 'tab-add';
      add.textContent = '+';
      add.title = 'New spec';
      add.addEventListener('click', function () {
        var n = clone(current());
        n.selector = uniqueSelector('.shadow');
        // Untouched, so renaming it to .dialog makes it a dialog.
        n.shapeAuto = true;
        specs.push(n);
        active = specs.length - 1;
        commit();
      });
      tabs.appendChild(add);
      document.getElementById('spec-count').textContent =
        specs.length + (specs.length === 1 ? ' spec' : ' specs');
    }

    function uniqueSelector(base) {
      var taken = specs.map(function (s) { return s.selector; });
      if (taken.indexOf(base) === -1) return base;
      var n = 2;
      while (taken.indexOf(base + '-' + n) !== -1) n++;
      return base + '-' + n;
    }

    /* The preview paints through a generated stylesheet rather than inline
       properties, because an inline value beats every selector — a `:hover`
       rule could never override it. One <style> holds the rest rule and one
       rule per state for the single preview and for every board slot. */

    var sheet = null;
    function styleSheetEl() {
      if (!sheet) {
        sheet = document.createElement('style');
        sheet.id = 'ds-state-css';
        document.head.appendChild(sheet);
      }
      return sheet;
    }

    function decls(baked) {
      return '  --ds-_img: url("' + baked.url + '");\n' +
             '  --ds-_top: ' + baked.insets.top + 'px;\n' +
             '  --ds-_right: ' + baked.insets.right + 'px;\n' +
             '  --ds-_bottom: ' + baked.insets.bottom + 'px;\n' +
             '  --ds-_left: ' + baked.insets.left + 'px;\n';
    }

    // Geometry and the outset/inset flag; the shadow itself comes from CSS.
    function sizeEl(el, s) {
      el.style.width = s.w + 'px';
      el.style.height = s.h + 'px';
      el.style.borderRadius = s.radius + 'px';
      el.setAttribute('data-ds-type', s.type === 'inset' ? 'inset' : 'outset');
      // Any inline shadow left by an older render would outrank the sheet.
      ['--ds-_img', '--ds-_top', '--ds-_right', '--ds-_bottom', '--ds-_left']
        .forEach(function (k) { el.style.removeProperty(k); });
    }

    /* The animated preview paints the same way the export does — real
       background declarations on a sprite — rather than through the
       --ds-_img custom property, so what you hover is what you ship. These
       selectors all carry an id or a second attribute, so they outrank the
       library's own `[data-dither-shadow]::before`. */
    function animRules(sel, spec, anim, sp) {
      var inset = spec.type === 'inset';
      var at = inset ? sel : sel + '::before';
      var ms = stateMs(spec, anim);
      var css = at + ' {\n' +
        (inset ? '' : '  content: "";\n  position: absolute;\n' +
                      insetDecl(sp.insets) + '  z-index: -1;\n' +
                      '  pointer-events: none;\n') +
        spriteDecls(sp, ms) + '}\n';

      var end = ' {\n  background-position: 0 100%;\n}\n';
      css += (inset ? sel + LIVE_SEL[anim] : sel + LIVE_SEL[anim] + '::before') + end;

      enabledStates(spec).forEach(function (k) {
        if (k === anim) return;
        var b = DitherShadow.bake(bakeSpec(stateParams(spec, k)));
        if (!b) return;
        var tgt = inset ? sel + LIVE_SEL[k] : sel + LIVE_SEL[k] + '::before';
        css += tgt + ' {\n' + (inset ? '' : insetDecl(b.insets)) +
          '  background-image: url("' + b.url + '");\n' +
          '  background-size: 100% 100%;\n  background-position: 0 0;\n' +
          '  transition: none;\n}\n';
      });

      // Pinning jumps straight to a frame; there is nothing to step through.
      enabledStates(spec).concat(['rest']).forEach(function (k) {
        var pre = sel + '[data-pin="' + k + '"]' + (inset ? '' : '::before');
        if (k === anim) {
          css += pre + ' {\n  background-position: 0 100%;\n  transition: none;\n}\n';
          return;
        }
        var b = DitherShadow.bake(bakeSpec(stateParams(spec, k)));
        if (!b) return;
        css += pre + ' {\n' +
          (inset ? '' : insetDecl(k === 'rest' ? sp.insets : b.insets)) +
          '  background-image: url("' +
            (k === 'rest' ? sp.url : b.url) + '");\n' +
          '  background-size: 100% ' + (k === 'rest' ? sp.frames * 100 : 100) + '%;\n' +
          '  background-position: 0 0;\n  transition: none;\n}\n';
      });

      return css;
    }

    function rulesFor(sel, spec) {
      var rest = DitherShadow.bake(bakeSpec(spec));
      if (!rest) return { css: '', baked: null };
      var anim = animatedState(spec);
      var sp = anim ? spriteFor(spec, anim) : null;
      if (sp) return { css: animRules(sel, spec, anim, sp),
                 baked: { url: sp.url, insets: sp.insets } };

      var css = sel + ' {\n' + decls(rest) + '}\n';
      var states = enabledStates(spec);

      states.forEach(function (k) {
        var b = DitherShadow.bake(bakeSpec(stateParams(spec, k)));
        if (b) css += sel + LIVE_SEL[k] + ' {\n' + decls(b) + '}\n';
      });

      // Pinned rules carry the same specificity as the live ones and are
      // emitted after them, so holding a state wins over pointer position.
      states.concat(['rest']).forEach(function (k) {
        var b = DitherShadow.bake(bakeSpec(stateParams(spec, k)));
        if (b) css += sel + '[data-pin="' + k + '"] {\n' + decls(b) + '}\n';
      });

      return { css: css, baked: rest };
    }

    function applyPin(el, spec) {
      if (pin === 'live' || (pin !== 'rest' && !(spec.states && spec.states[pin]))) {
        el.removeAttribute('data-pin');
      } else {
        el.setAttribute('data-pin', pin);
      }
      // Focus has to be reachable for :focus-visible to ever match.
      if (enabledStates(spec).indexOf('focus') >= 0) el.setAttribute('tabindex', '0');
      else el.removeAttribute('tabindex');
    }

    function renderStates() {
      var box = document.getElementById('states');
      var c = current();
      box.innerHTML = '';

      ['rest'].concat(STATE_KEYS).forEach(function (k) {
        var on = k === 'rest' || !!(c.states && c.states[k]);
        var b = document.createElement('button');
        b.className = 'chip';
        b.type = 'button';
        b.setAttribute('data-on', on ? 'true' : 'false');
        b.setAttribute('aria-pressed', editing === k ? 'true' : 'false');
        b.textContent = on ? k : '+ ' + k;

        if (on && k !== 'rest') {
          var x = document.createElement('span');
          x.className = 'chip-x';
          x.textContent = '×';
          x.title = 'remove this state';
          x.addEventListener('click', function (e) {
            e.stopPropagation();
            delete c.states[k];
            if (editing === k) editing = 'rest';
            if (pin === k) pin = 'live';
            commit();
          });
          b.appendChild(x);
        }

        b.addEventListener('click', function () {
          if (!on) addState(c, k);
          editing = k;
          commit();
        });
        box.appendChild(b);
      });

      document.getElementById('state-hint').textContent = editing === 'rest'
        ? 'Editing the resting shadow.'
        : 'Editing the ' + editing + ' shadow, a variation of ' +
          (STATE_PARENT[editing] === 'hover' ? 'hover (or rest when hover is off)' : 'rest') +
          '. Size, shape and outset/inset stay shared.';

      renderAnim();
    }

    /* Frames and duration for the open state.

       These rows are built once and then only synced, like the sliders
       above. Rebuilding them on every commit tore the element out from
       under the pointer mid-drag, which made the time slider feel sticky
       and drop its grip — the sliders in the dock never had the problem
       because they have always been built once. */
    var animEls = null;

    function buildAnim() {
      var box = document.getElementById('state-anim');
      box.innerHTML = '';
      animEls = { rows: {} };

      function row(key, label, min, max, step, unit, set) {
        var r = document.createElement('div');
        r.className = 'anim-row';
        var id = 'anim-' + key;
        var l = document.createElement('label');
        l.textContent = label;
        l.htmlFor = id;

        var i = document.createElement('input');
        i.id = id;
        i.type = 'range';
        i.min = min; i.max = max; i.step = step;

        var val = document.createElement('span');
        val.className = 'ctrl-val';
        var num = document.createElement('input');
        num.className = 'num';
        num.type = 'number';
        num.min = min; num.max = max; num.step = step;
        num.setAttribute('aria-label', label);
        var u = document.createElement('span');
        u.className = 'num-unit';
        u.textContent = unit;
        val.appendChild(Playground.stepper(num)); val.appendChild(u);

        i.addEventListener('input', function () { set(+i.value); commit(); });

        function take(v, clamp) {
          if (v !== v) { if (clamp) syncAnim(); return; }
          if (!clamp && (v < min || v > max)) return;
          var out = Math.max(min, Math.min(max, Math.round(v / step) * step));
          set(out);
          if (clamp) num.value = out;
          commit();
        }
        num.addEventListener('input', function () { take(parseFloat(num.value), false); });
        num.addEventListener('change', function () { take(parseFloat(num.value), true); });

        r.appendChild(l); r.appendChild(i); r.appendChild(val);
        box.appendChild(r);
        animEls.rows[key] = { row: r, range: i, num: num };
      }

      row('frames', 'frames', 1, 8, 1, 'frames', function (v) {
        var c = current();
        if (editing === 'rest' || !c.states || !c.states[editing]) return;
        c.states[editing].frames = v;
        // One sprite is the element's background, so one state animates.
        if (v > 1) STATE_KEYS.forEach(function (k) {
          if (k !== editing && c.states[k]) c.states[k].frames = 1;
        });
      });

      row('ms', 'time', 40, 600, 20, 'ms', function (v) {
        var c = current();
        if (editing === 'rest' || !c.states || !c.states[editing]) return;
        c.states[editing].ms = v;
      });

      // Runtime motion only: hold a stable pattern while the shadow moves.
      var st = document.createElement('label');
      st.className = 'check-row';
      st.innerHTML = '<input type="checkbox" id="anim-steady"> steady pattern while moving';
      st.querySelector('input').addEventListener('change', function () {
        current().motionSteady = this.checked;
        commit();
      });
      box.appendChild(st);
      animEls.steady = st;

      var p = document.createElement('p');
      p.className = 'hint';
      box.appendChild(p);
      animEls.hint = p;
    }

    function syncAnim() {
      var c = current();
      var box = document.getElementById('state-anim');
      var on = editing !== 'rest' && c.states && c.states[editing];
      box.hidden = !on;
      if (!on) return;

      var anim = animatedState(c);
      var frames = stateFrames(c, editing);
      var ms = stateMs(c, editing);

      set('frames', frames);
      set('ms', ms);
      // Runtime has no frames to count, but its motion prototype runs for
      // the same time; baked shows the time only once there is a sprite.
      animEls.rows.frames.row.hidden = mode !== 'baked';
      animEls.rows.ms.row.hidden = mode === 'baked' && frames < 2;
      animEls.steady.hidden = mode === 'baked';
      animEls.steady.querySelector('input').checked = !!c.motionSteady;

      function set(key, v) {
        var r = animEls.rows[key];
        r.range.value = v;
        // Never rewrite the field someone is typing into.
        if (document.activeElement !== r.num) r.num.value = v;
      }

      var p = animEls.hint;
      if (mode !== 'baked') {
        p.textContent = 'Runtime CSS exports a hard swap. The runtime motion view compares it ' +
          'with two prototypes that stay 1-bit while they move: re-dithering every frame, ' +
          'and a dot dissolve. Neither is in the export yet.';
      } else if (frames === 1) {
        p.textContent = 'One frame: the shadow swaps on contact. Raise it to step through re-baked frames instead of cross-fading, which would leave every dot half-opaque.';
      } else if (anim && anim !== editing) {
        p.textContent = 'The ' + anim + ' state is already stepping, and only one state can — the sprite is the element\'s background.';
      } else {
        var sp = spriteFor(c, editing);
        p.textContent = frames + ' frames over ' + ms + ' ms' +
          (sp ? ' · sprite ' + kb(sp.url.length) : ' · baking…') +
          '. Reverses on its own when the pointer leaves.';
      }
    }

    function renderAnim() {
      if (!animEls) buildAnim();
      syncAnim();
    }

    function renderPin() {
      var box = document.getElementById('pin-seg');
      var opts = ['live', 'rest'].concat(enabledStates(current()));
      if (opts.indexOf(pin) < 0) pin = 'live';
      box.innerHTML = '';
      opts.forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-pin-opt', k);
        b.setAttribute('aria-pressed', pin === k ? 'true' : 'false');
        b.textContent = k;
        b.title = k === 'live'
          ? 'Interact with the component to see its states'
          : 'Hold the ' + k + ' state';
        b.addEventListener('click', function () { pin = k; commit(); });
        box.appendChild(b);
      });
    }

    function renderPreview() {
      if (view !== 'motion') stopMotion();
      if (view === 'motion') { renderMotion(); return; }
      if (view !== 'spec') { renderBoard(); return; }
      // The same component the board shows, so the two views agree.
      var s = current();
      var shape = SHAPES[s.shape] || SHAPES.card;
      host.className = 'cmp' + (shape.cls ? ' ' + shape.cls : '');
      host.innerHTML = shape.render(s);
      sizeEl(host, s);
      applyPin(host, s);
      styleSheetEl().textContent = rulesFor('#host', s).css;
    }

    // Every spec at once, each on the component it stands for. Clicking one
    // selects it for editing, so the loop is: see the set, pick, adjust.
    function renderBoard() {
      var board = document.getElementById('board');
      board.innerHTML = '';
      var css = '';

      specs.forEach(function (s, i) {
        var shape = SHAPES[s.shape] || SHAPES.card;

        var slot = document.createElement('div');
        slot.className = 'slot';
        slot.setAttribute('data-active', i === active ? 'true' : 'false');

        var el = document.createElement('div');
        el.className = 'cmp' + (shape.cls ? ' ' + shape.cls : '');
        el.setAttribute('data-dither-shadow', '');
        el.setAttribute('data-slot', String(i));
        el.innerHTML = shape.render(s);
        sizeEl(el, s);
        applyPin(el, s);
        var r = rulesFor('.cmp[data-slot="' + i + '"]', s);
        css += r.css;
        var baked = r.baked;

        var cap = document.createElement('div');
        cap.className = 'slot-cap';
        // Clear this shadow's own reach, which differs per spec.
        cap.style.marginTop = ((baked ? Math.abs(baked.insets.bottom) : 0) + 14) + 'px';
        cap.innerHTML = '<b></b><br>';
        cap.querySelector('b').textContent = s.selector;
        cap.appendChild(document.createTextNode(
          s.w + '×' + s.h + ' · ' + s.algorithm + ' · ' + s.pixel + 'px' +
          (mode === 'baked' && baked ? ' · ' + kb(baked.url.length) : '')
        ));

        function pick() { active = i; renderAll(); }
        el.addEventListener('click', pick);
        cap.addEventListener('click', pick);

        slot.appendChild(el);
        slot.appendChild(cap);
        board.appendChild(slot);
      });

      styleSheetEl().textContent = css;
    }

    /* ---------------- runtime motion (prototype) ----------------
       The same component three times, moving between rest and one state in
       three ways: the hard swap runtime CSS exports today, and the two
       DitherMotion prototypes. Hover or press any of them, or play all three
       together. The swap copy is driven by the same rules as the preview;
       the other two draw their shadow on a canvas of their own. */

    var motionCtl = [];        // DitherMotion controllers on screen
    var motionTimer = 0;       // the play loop
    var motionStats = 0;       // the per-frame readout
    var motionPlaying = false;
    var motionOn = false;      // where the play loop currently is

    var MOTION_KINDS = [
      { key: 'swap',     name: 'Instant swap',
        about: 'What runtime CSS exports now: one frame.' },
      { key: 'live',     name: 'Live re-dither',
        about: 'Every frame dithered again while the values blend.' },
      { key: 'dissolve', name: 'Dot dissolve',
        about: 'Each dot flips once, when its density crosses.' }
    ];

    function motionState(spec) {
      var on = enabledStates(spec).filter(function (k) { return k !== 'disabled'; });
      if (editing !== 'rest' && on.indexOf(editing) >= 0) return editing;
      return on[0] || null;
    }

    function stopMotion() {
      motionCtl.forEach(function (m) { m.ctl.destroy(); });
      motionCtl = [];
      clearInterval(motionStats);
      motionStats = 0;
      if (!motionPlaying) { clearInterval(motionTimer); motionTimer = 0; }
    }

    // One place that moves every copy, so the three stay in step.
    function motionTo(k) {
      Array.prototype.forEach.call(document.querySelectorAll('#motion .cmp[data-mo="swap"]'),
        function (el) {
          if (k === 'rest') el.setAttribute('data-pin', 'rest');
          else el.setAttribute('data-pin', k);
        });
      motionCtl.forEach(function (m) { m.ctl.set(k); });
    }

    function setPlaying(on) {
      motionPlaying = on;
      clearInterval(motionTimer);
      motionTimer = 0;
      var b = document.getElementById('motion-play');
      if (b) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.textContent = on ? 'Stop' : 'Play';
      }
      if (!on) {
        motionOn = false;
        motionTo('rest');
        Array.prototype.forEach.call(document.querySelectorAll('#motion .cmp[data-mo="swap"]'),
          function (el) { el.removeAttribute('data-pin'); });
        return;
      }
      var s = current(), k = motionState(s);
      if (!k) return;
      // Long enough to see each end at rest before it moves again.
      var hold = stateMs(s, k) + 900;
      motionOn = true;
      motionTo(k);
      motionTimer = setInterval(function () {
        var kk = motionState(current());
        if (!kk) { setPlaying(false); return; }
        motionOn = !motionOn;
        motionTo(motionOn ? kk : 'rest');
      }, hold);
    }

    function renderMotion() {
      stopMotion();
      var box = document.getElementById('motion');
      box.innerHTML = '';
      var s = current();
      var k = motionState(s);

      var head = document.createElement('div');
      head.className = 'motion-head';
      if (!k) {
        head.innerHTML = '<p class="hint">Add a hover, press or focus state to compare how ' +
          'runtime CSS could move between states.</p>';
        box.appendChild(head);
        return;
      }
      head.innerHTML =
        '<button class="btn" id="motion-play" aria-pressed="false">Play</button>' +
        '<span class="motion-what"></span>';
      head.querySelector('.motion-what').textContent =
        'rest ⇄ ' + k + ' · ' + stateMs(s, k) + ' ms · ' + s.algorithm +
        (s.motionSteady ? ' · steady while moving' : '');
      head.querySelector('#motion-play').addEventListener('click', function () {
        setPlaying(!motionPlaying);
      });
      box.appendChild(head);

      var row = document.createElement('div');
      row.className = 'motion-row';
      box.appendChild(row);

      var shape = SHAPES[s.shape] || SHAPES.card;
      // The swap copy is the export as it stands: no sprite, so a hard swap.
      var swapSpec = JSON.parse(JSON.stringify(s));
      STATE_KEYS.forEach(function (kk) { if (swapSpec.states && swapSpec.states[kk]) swapSpec.states[kk].frames = 1; });
      var css = '';

      var states = { rest: bakeSpec(s) }, durations = {};
      enabledStates(s).forEach(function (kk) {
        states[kk] = bakeSpec(stateParams(s, kk));
        durations[kk] = stateMs(s, kk);
      });

      var reach = 0;
      Object.keys(states).forEach(function (kk) {
        var st = states[kk];
        reach = Math.max(reach, (st.type === 'inset' ? 0 : st.blur + Math.max(0, st.spread) + Math.max(0, st.offsetY)));
      });

      MOTION_KINDS.forEach(function (kind) {
        var slot = document.createElement('div');
        slot.className = 'slot motion-slot';
        var el = document.createElement('div');
        el.className = 'cmp' + (shape.cls ? ' ' + shape.cls : '');
        el.setAttribute('data-mo', kind.key);
        el.innerHTML = shape.render(s);
        sizeEl(el, s);

        var cap = document.createElement('div');
        cap.className = 'slot-cap';
        cap.style.marginTop = (reach + 14) + 'px';
        cap.innerHTML = '<b></b><br><span class="mo-about"></span><br><span class="mo-cost"></span>';
        cap.querySelector('b').textContent = kind.name;
        cap.querySelector('.mo-about').textContent = kind.about;

        slot.appendChild(el);
        slot.appendChild(cap);
        row.appendChild(slot);

        if (kind.key === 'swap') {
          el.setAttribute('data-dither-shadow', '');
          css += rulesFor('#motion .cmp[data-mo="swap"]', swapSpec).css;
          cap.querySelector('.mo-cost').textContent = 'one bake per state';
          return;
        }

        var ctl = DitherMotion.attach(el, {
          states: states, mode: kind.key, durations: durations, steady: !!s.motionSteady
        });
        motionCtl.push({ ctl: ctl, cost: cap.querySelector('.mo-cost'), el: el });
        el.dsMotion = ctl;   // for inspection from the console and the tests

        // Hover and press, worked out the way the CSS states would be.
        var over = false, down = false, focused = false;
        function resolve() {
          if (motionPlaying) return;
          var want = down && states.active ? 'active'
                   : over && states.hover ? 'hover'
                   : focused && states.focus ? 'focus' : 'rest';
          ctl.set(want);
        }
        el.addEventListener('pointerenter', function () { over = true; resolve(); });
        el.addEventListener('pointerleave', function () { over = false; down = false; resolve(); });
        el.addEventListener('pointerdown', function () { down = true; resolve(); });
        el.addEventListener('pointerup', function () { down = false; resolve(); });
        el.addEventListener('focusin', function () { focused = true; resolve(); });
        el.addEventListener('focusout', function () { focused = false; resolve(); });
      });

      styleSheetEl().textContent = css;

      function readout() {
        motionCtl.forEach(function (m) {
          var st = m.ctl.stats;
          m.cost.textContent = st.frames
            ? (st.totalMs / st.frames).toFixed(2) + ' ms a frame · worst ' +
              st.maxMs.toFixed(1) + ' · ' + st.cells + ' cells'
            : st.cells + ' cells · move it to measure';
        });
      }
      readout();
      motionStats = setInterval(readout, 400);

      // A render mid-play rebuilds the copies; put them back where the loop is.
      if (motionPlaying) motionTo(motionOn ? k : 'rest');
    }

    // The mode changes what several labels mean, so they are written here
    // rather than in the markup.
    function renderMode() {
      var baked = mode === 'baked';

      // The motion comparison is about what runtime CSS could do; baked CSS
      // already steps through real frames.
      document.getElementById('view-motion').hidden = baked;
      if (baked && view === 'motion') document.querySelector('#view-seg [data-view="spec"]').click();

      document.getElementById('mode-name').textContent =
        baked ? 'baked css' : 'runtime css';

      document.querySelector('.mode-badge').title = baked
        ? 'Exports a stylesheet with the dither baked in. No JavaScript needed.'
        : 'Exports custom properties. The script redraws each shadow as its element changes.';

      document.getElementById('drawer-title').textContent =
        baked ? 'Export — baked CSS' : 'Export — runtime CSS';

      // Short enough for a control bar; the long form is the tooltip.
      var sl = document.getElementById('size-label');
      sl.textContent = baked ? 'target' : 'preview';
      sl.title = baked
        ? 'Target size — width / height / radius'
        : 'Preview size — width / height / radius';

      document.getElementById('size-hint').textContent = baked
        ? 'The shadow is baked at this size and shipped locked to it.'
        : 'Preview only. Not exported — the real element decides its own size.';

      document.getElementById('mode-note').innerHTML = baked
        ? 'Baked CSS carries the dither as a PNG data URL, so it needs no ' +
          'JavaScript — but each shadow is tied to the size above it, and an ' +
          'element of another size will stretch it. The host still needs ' +
          '<code>position: relative</code> and must not be a stacking context.'
        : 'Runtime CSS is just the custom properties — a few hundred bytes, and ' +
          'it adapts to any element size. The page needs ' +
          '<code>dither-shadow.css</code> and <code>dither-shadow.js</code>, a ' +
          '<code>data-dither-shadow</code> attribute on each host, and one call ' +
          'to <code>DitherShadow.init()</code>.';
    }

    function renderExport() {
      var css = exportCSS();
      // Data URLs run to tens of kB. Show them clipped, copy them whole.
      var shown = css.replace(/data:image\/png;base64,([^"]{48})[^"]*/g,
        function (_, head) { return 'data:image/png;base64,' + head + '…'; });
      out.textContent = shown;

      var count = scope === 'all' ? specs.length : 1;
      document.getElementById('size-meta').textContent =
        count + (count === 1 ? ' spec' : ' specs') + ' · ' + kb(css.length) +
        (mode === 'baked' ? ' · no runtime' : ' · needs dither-shadow.js');
    }

    /* Playground draws the shadow's settings and keeps them in step. The
       model points them at whichever state is being edited. */
    var form = null;

    var shadowModel = {
      get: function () {
        var s = stateParams(current(), editing);   // shadow fields follow the state
        var out = {}, k;
        for (k in s) out[k] = s[k];
        out.color = s.colorMode === 'fixed' ? s.color : 'auto';
        return out;
      },
      set: function (id, v) {
        var t = editTarget();
        if (id === 'color') {
          t.colorMode = v === 'auto' ? 'auto' : 'fixed';
          if (v !== 'auto') t.color = v;
        } else t[id] = v;
        commit();
      }
    };

    function buildControls() {
      form = Playground.settings({
        character: byId('settings-character'),
        elevation: byId('settings-elevation')
      }, SETTINGS, shadowModel);

      var shapeSel = document.getElementById('shape');
      Object.keys(SHAPES).forEach(function (k) {
        var o = document.createElement('option');
        o.value = k; o.textContent = SHAPES[k].label;
        shapeSel.appendChild(o);
      });
      shapeSel.addEventListener('change', function () {
        current().shape = shapeSel.value;
        current().shapeAuto = false;   // chosen by hand; stop second-guessing
        commit();
      });

      document.getElementById('selector').addEventListener('input', function () {
        var cur = current();
        cur.selector = this.value || '.shadow';
        // While the shape is still inferred, follow the selector: typing
        // ".dialog" should show a dialog. Deliberately not calling
        // renderControls, which would rewrite this input mid-keystroke.
        if (cur.shapeAuto) {
          var inferred = inferShape(cur.selector);
          if (inferred !== cur.shape) {
            cur.shape = inferred;
            document.getElementById('shape').value = inferred;
          }
        }
        renderTabs(); renderPreview(); renderExport(); saveSpecs();
      });

      ['w', 'h', 'radius'].forEach(function (k) {
        document.getElementById(k).addEventListener('input', function () {
          var v = parseFloat(this.value);
          if (!isNaN(v)) { current()[k] = v; commit(); }
        });
      });
    }

    function renderControls() {
      var c = current();
      form.sync();
      document.getElementById('shape').value = c.shape;
      setSeg('type-seg', 'data-dstype', c.type);
      document.getElementById('selector').value = c.selector;
      document.getElementById('w').value = c.w;
      document.getElementById('h').value = c.h;
      document.getElementById('radius').value = c.radius;
    }

    function renderAll() {
      renderTabs();
      renderMaster();
      renderStates();
      renderPin();
      renderControls();
      renderPreview();
      renderExport();
      renderStatus();
    }

    /* The foot of the window reports what the reference's does: a ready
       light, what is being worked on, and what is selected. */
    function renderStatus() {
      var c = current();
      api.setBusy(spritePending.size > 0, 'Baking frames…');
      var baked = DitherShadow.bake(bakeSpec(c));
      document.getElementById('cb-name').textContent = editing;
      document.getElementById('st-spec').innerHTML = '';
      document.getElementById('st-spec').append(
        c.selector + ' · ' + (SHAPES[c.shape] || SHAPES.card).label);
      document.getElementById('st-size').textContent =
        c.w + '×' + c.h + ' · ' + c.type + ' · ' + c.algorithm +
        (mode === 'baked' && baked ? ' · ' + kb(baked.url.length) : '');
      var st = enabledStates(c);
      var anim = animatedState(c);
      document.getElementById('st-sel').textContent =
        editing === 'rest'
          ? (st.length ? 'rest · +' + st.join(' +') : 'rest only')
          : 'editing ' + editing + (anim === editing
              ? ' · steps ' + stateFrames(c, editing) + ' frames' : '');
    }

    var frame = null;
    function commit() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        renderAll();
        saveSpecs();
      });
    }


    /* ---------------- screens ---------------- */

    function showChooser() {
      api.showIntro();
      // At pixel 1 a card-sized shadow is ~170k cells and tens of
      // milliseconds. It is decoration, so let the text paint first and bake
      // on the next idle turn.
      var bake = function () { DitherShadow.init(byId('chooser')); };
      if (window.requestIdleCallback) requestIdleCallback(bake, { timeout: 500 });
      else setTimeout(bake, 0);
    }

    function enterStudio(m) {
      mode = m;
      saveMode();
      api.showShell();
      renderMode();
      renderAll();
    }

    Array.prototype.forEach.call(document.querySelectorAll('.choice'), function (b) {
      b.addEventListener('click', function () { enterStudio(b.getAttribute('data-mode')); });
    });
    byId('change-mode').addEventListener('click', showChooser);

    /* ---------------- controls ---------------- */

    segment('view-seg', 'data-view', function (v) {
      view = v;
      document.getElementById('canvas').setAttribute('data-view', v);
      document.getElementById('zoomer').hidden = v !== 'spec';
      document.getElementById('board').hidden = v !== 'theme';
      document.getElementById('motion').hidden = v !== 'motion';
      // Zoom is an inspection tool for one element; it means nothing on the board.
      api.setZoomVisible(v === 'spec');
      renderPreview();
    });

    segment('scope-seg', 'data-scope', function (v) { scope = v; renderExport(); });

    segment('master-what', 'data-what', function (v) { masterWhat = v; renderMaster(); });

    document.getElementById('master-states').addEventListener('click', function () {
      masterStates = !masterStates;
      renderMaster();
    });
    document.getElementById('master-all').addEventListener('click', function () {
      masterTargets = null;            // null means every other spec
      renderMaster();
    });
    document.getElementById('master-none').addEventListener('click', function () {
      masterTargets = new Set();
      renderMaster();
    });
    document.getElementById('master-apply').addEventListener('click', applyMaster);
    document.getElementById('master-undo').addEventListener('click', undoMaster);

    segment('type-seg', 'data-dstype', function (v) { current().type = v; commit(); });


    document.getElementById('copy').addEventListener('click', function () {
      var css = exportCSS();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(css).then(
          function () { toast('Copied ' + kb(css.length) + ' of CSS'); },
          function () { toast('Copy blocked — use Download instead'); }
        );
      } else {
        toast('Clipboard unavailable — use Download');
      }
    });

    document.getElementById('download').addEventListener('click', function () {
      offerFile({
        text: exportCSS(),
        type: 'text/css',
        localName: 'dither-shadow.css',
        hostedName: 'dither-shadow.css.txt',
        hostedToast: 'Saved as .txt — rename it to .css'
      });
    });

    document.getElementById('save-json').addEventListener('click', function () {
      offerFile({
        text: JSON.stringify(specs, null, 2),
        type: 'application/json',
        localName: 'dither-shadow-specs.json',
        hostedName: 'dither-shadow-specs.json',
        hostedToast: 'Saved ' + specs.length + ' specs'
      });
    });

    var file = document.getElementById('file');
    document.getElementById('load-json').addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var v = JSON.parse(r.result);
          if (!Array.isArray(v) || !v.length) throw new Error('not a spec list');
          specs = v.map(upgradeSpec);
          active = 0;
          commit();
          toast('Loaded ' + specs.length + ' specs');
        } catch (e) {
          toast('Could not read that file');
        }
        file.value = '';
      };
      r.readAsText(f);
    });

    document.getElementById('dup').addEventListener('click', function () {
      var n = clone(current());
      n.selector = uniqueSelector(n.selector);
      specs.splice(active + 1, 0, n);
      active += 1;
      commit();
      toast('Duplicated');
    });

    document.getElementById('del').addEventListener('click', function () {
      if (specs.length === 1) { toast('Keep at least one spec'); return; }
      specs.splice(active, 1);
      active = Math.max(0, active - 1);
      commit();
      toast('Deleted');
    });

    /* Only the chooser's own cards are drawn in ink; the board's components
       carry their own colour in their spec, so they are left alone. Bakes are
       keyed by colour, so a new ink simply misses the cache — no clearing. */
    repaint = function () {
      if (!api.isShellShown()) { DitherShadow.refresh(byId('chooser')); return; }
      // Specs on 'follow theme' are drawn in the new ink, so the preview and
      // the export both have to be rebuilt.
      renderAll();
    };

    /* ---------------- menus ---------------- */

    MENUS = [
      { name: 'File', items: [
        { label: 'New spec',        run: function () { document.querySelector('.tab-add').click(); } },
        { label: 'Duplicate spec',  run: function () { byId('dup').click(); } },
        { label: 'Delete spec',     run: function () { byId('del').click(); },
          off: function () { return specs.length < 2; } },
        null,
        { label: 'Load specs…',     run: function () { byId('load-json').click(); } },
        { label: 'Save specs',      run: function () { byId('save-json').click(); } },
        null,
        { label: 'Copy CSS',        run: function () { byId('copy').click(); } },
        { label: 'Download CSS',    run: function () { byId('download').click(); } },
        null,
        { label: 'Change export mode…', run: function () { byId('change-mode').click(); } }
      ] },
      { name: 'Edit', items: [
        { label: 'Undo apply',      run: function () { byId('master-undo').click(); },
          off: function () { return byId('master-undo').hidden; } },
        null,
        { label: 'Apply to components…', run: function () { api.openPanel('pg-apply'); },
          off: function () { return specs.length < 2; } }
      ] },
      { name: 'State', items: STATE_KEYS.map(function (k) {
          return { label: k.charAt(0).toUpperCase() + k.slice(1),
                   on: function () { return !!(current().states || {})[k]; },
                   run: function () {
                     var c = current();
                     if (c.states && c.states[k]) { delete c.states[k]; if (editing === k) editing = 'rest'; }
                     else { addState(c, k); editing = k; }
                     commit();
                   } };
        }).concat([null, { label: 'Edit the resting shadow',
                           on: function () { return editing === 'rest'; },
                           run: function () { editing = 'rest'; commit(); } }]) },
      { name: 'View', items: [
        { label: 'This spec',       on: function () { return view === 'spec'; },
          run: function () { document.querySelector('#view-seg [data-view="spec"]').click(); } },
        { label: 'All components',  on: function () { return view === 'theme'; },
          run: function () { document.querySelector('#view-seg [data-view="theme"]').click(); } },
      ] },
      { name: 'Help', items: [
        { label: 'Baked or runtime?', run: function () { byId('change-mode').click(); } },
        null,
        { label: 'Streamline Pixel Mono icons (CC BY 4.0)',
          run: function () { open('https://www.streamlinehq.com/icons/pixel', '_blank', 'noopener'); } },
        { label: 'pixelarticons (MIT)',
          run: function () { open('https://github.com/halfmage/pixelarticons', '_blank', 'noopener'); } }
      ] }
    ];

    /* ---------------- boot ---------------- */

    // The page dithers its own shadows with a different algorithm every load.
    // Only this page's chrome is affected; saved specs are never touched.
    var SITE_ALGOS = ['atkinson', 'floyd', 'bayer4', 'bayer8', 'blue', 'white', 'lines', 'halftone'];
    var siteAlgo = SITE_ALGOS[Math.floor(Math.random() * SITE_ALGOS.length)];
    document.documentElement.style.setProperty('--ds-algorithm', siteAlgo);
    byId('site-algo').textContent = siteAlgo;

    Array.prototype.forEach.call(document.querySelectorAll('.choice-ico'),
      function (el) { el.innerHTML = icon(el.getAttribute('data-ico'), 22); });

    buildControls();
    if (mode) { enterStudio(mode); } else { showChooser(); }
  }
})();

