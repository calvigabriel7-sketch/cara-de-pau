/** Responder inclinando o celular. O sensor só é lido enquanto a vez está valendo, e nada dele é guardado. */
import { useEffect, useRef, useState } from 'react';

/** cima: a tela aponta para o teto. baixo: para o chão. */
export type Side = 'cima' | 'baixo';

/** Até aqui o celular conta como em pé, na testa. */
const REST = 0.45;
/** A partir daqui conta como inclinado, uns 45 graus. A folga entre os dois evita resposta em dobro. */
const FULL = 0.7;

/**
 * Para onde a tela aponta: 1 é o teto, 0 é em pé, -1 é o chão. Usa os dois ângulos juntos porque
 * assim o valor é o mesmo com o celular em pé ou deitado, e em qualquer aparelho.
 */
export const facing = (beta: number, gamma: number) => Math.cos((beta * Math.PI) / 180) * Math.cos((gamma * Math.PI) / 180);

/** Uma leitura do sensor. Só responde de novo depois que o celular volta a ficar em pé. */
export function readTilt(ready: boolean, face: number): [ready: boolean, side: Side | null] {
  if (Math.abs(face) <= REST) return [true, null];
  if (ready && Math.abs(face) >= FULL) return [false, face > 0 ? 'cima' : 'baixo'];
  return [ready, null];
}

type Asks = { requestPermission?: () => Promise<string> };
/** No iPhone, o acesso ao movimento depende de um toque e de um "Permitir". */
const asks = () => typeof DeviceOrientationEvent !== 'undefined' && typeof (DeviceOrientationEvent as unknown as Asks).requestPermission === 'function';

/** O sensor já respondeu desde que o app abriu. Computador e aparelho sem sensor nunca respondem. */
let working = false;
export const mustAllow = () => asks() && !working;

/** Precisa ser chamado direto do toque. Se a pessoa negar, os botões continuam valendo. */
export async function allowTilt(): Promise<void> {
  try {
    if (asks()) await (DeviceOrientationEvent as unknown as Required<Asks>).requestPermission();
  } catch {
    /* sem acesso: segue pelos botões */
  }
}

/** Chama `act` a cada inclinada e diz se o sensor está respondendo. */
export function useTilt(on: boolean, act: (side: Side) => void): boolean {
  const [live, setLive] = useState(working);
  const latest = useRef(act);
  latest.current = act;
  useEffect(() => {
    if (!on) return;
    let ready = false;
    const read = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      working = true;
      setLive(true);
      const [next, side] = readTilt(ready, facing(e.beta, e.gamma));
      ready = next;
      if (side) latest.current(side);
    };
    window.addEventListener('deviceorientation', read);
    return () => window.removeEventListener('deviceorientation', read);
  }, [on]);
  return on && live;
}
