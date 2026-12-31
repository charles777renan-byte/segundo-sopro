import { material } from '../material.ts';

// Menos contraste que os personagens: o cenário fica atrás deles também na cor.
export const PEDRA = material('#33304a', '#4c4a62 #6c6b80 #908e98 #b4aea8 #d6ccb6', { grao: [0.12, 9, 9, 9] });
export const MUSGO = material('#26332c', '#3c5540 #5a7446 #83924c #b3ac5e', { grao: [0.25, 14, 14, 14] });
export const MADEIRA = material('#2a1722', '#43283a #6b4038 #97633f #c59158', { grao: [0.22, 6, 40, 6] });
export const PALHA = material('#4a2c1c', '#855428 #bd8538 #e3b558 #f8dc90', { grao: [0.34, 22, 26, 22] });
export const CORDA = material('#3a2220', '#5b3730 #87553c #b27c4e');
export const FOLHAGEM = material('#1f2f35', '#2c4a42 #46693f #7f8f45 #c7b559', { grao: [0.26, 14, 14, 14] });
export const FERRO = material('#14141c', '#262834 #444857 #71788a #aab2bc', { metal: 0.4 });
export const CHAMA = material('#7a4a1a', '#f0a63c #ffc65a #ffe9a0 #fffbe2', { luz: 0.55 });
