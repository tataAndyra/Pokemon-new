import React, { useState } from 'react';
import { Coffee, Heart, Send, X, CheckCircle2 } from 'lucide-react';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { sendSupportMessage, type SupportKind } from '../services/firebase';

/**
 * "Me paga um café (sem leite)" — doação/contato da tela inicial.
 * O visitante deixa nome + Discord/e-mail; a mensagem vai pra caixa
 * privada do DEV (coleção support_inbox, só a conta do dono lê).
 * O destino nunca aparece na tela.
 */
export const SupportModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const uiLang = useUiLanguage();
  const en = uiLang === 'en';
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [kind, setKind] = useState<SupportKind>('doacao');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  if (!open) return null;

  const reset = () => {
    setName('');
    setContact('');
    setKind('doacao');
    setAmount('');
    setMessage('');
    setStatus('idle');
    setErrorText('');
  };

  const close = () => {
    sound.playClick();
    reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    if (contact.trim().length < 3) {
      setErrorText(en ? 'Leave a valid Discord or e-mail so we can reach you.' : 'Deixe um Discord ou e-mail válido pra te chamarmos.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    setErrorText('');
    try {
      await sendSupportMessage({
        name,
        contact,
        kind,
        ...(kind === 'doacao' && amount.trim() ? { amount } : {}),
        ...(message.trim() ? { message } : {}),
      });
      setStatus('sent');
      sound.playBadge();
    } catch (err) {
      console.error('[support] envio falhou:', err);
      setStatus('error');
      setErrorText(
        en
          ? 'Could not send right now. Check your connection and try again in a bit.'
          : 'Não consegui enviar agora. Confira sua conexão e tenta de novo daqui a pouco.',
      );
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400';

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-sm"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Buy me a coffee (no milk)' : 'Me paga um café (sem leite)'}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-slate-900 border border-amber-500/45 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3.5 py-3 border-b border-slate-700 bg-slate-950/70 sticky top-0">
          <Coffee className="w-5 h-5 text-amber-400 shrink-0" />
          <h2 className="font-display font-bold text-sm sm:text-base flex-1 min-w-0">
            {en ? '☕ Buy me a coffee (no milk)' : '☕ Me paga um café (sem leite)'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={en ? 'Close' : 'Fechar'}
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">{en ? 'Close' : 'Fechar'}</span>
          </button>
        </div>

        {status === 'sent' ? (
          <div className="px-4 py-8 flex flex-col items-center text-center gap-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400" />
            <p className="font-display font-bold text-base">
              {en ? 'Got it — thank you! 💛' : 'Recebido — muito obrigado! 💛'}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              {en
                ? 'Your message is in. The dev will reach you on the contact you left.'
                : 'Sua mensagem chegou. O DEV vai te chamar no contato que você deixou.'}
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-1 min-h-[44px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black text-xs cursor-pointer"
            >
              {en ? 'Awesome!' : 'Show!'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-4 py-3.5 flex flex-col gap-3">
            <p className="text-[13px] leading-relaxed text-slate-300">
              {en
                ? 'PokeEevee is free, made by one fan. If it made your day, a coffee (no milk!) keeps the servers on. Leave your Discord or e-mail and the dev sorts the rest with you — nothing is charged here.'
                : 'O PokeEevee é gratuito, feito por um fã. Se ele alegrou seu dia, um café (sem leite!) ajuda a manter o servidor no ar. Deixe seu Discord ou e-mail e o DEV combina o resto com você — nada é cobrado aqui.'}
            </p>

            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={en ? 'Type' : 'Tipo'}>
              <button
                type="button"
                role="radio"
                aria-checked={kind === 'doacao'}
                onClick={() => {
                  sound.playClick();
                  setKind('doacao');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  kind === 'doacao'
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/60'
                }`}
              >
                <Coffee className="w-4 h-4" />
                {en ? 'Donate a coffee' : 'Doar um café'}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={kind === 'contato'}
                onClick={() => {
                  sound.playClick();
                  setKind('contato');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  kind === 'contato'
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-sky-500/60'
                }`}
              >
                <Heart className="w-4 h-4" />
                {en ? 'Just talk' : 'Só conversar'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor="support-name">
                {en ? 'Your trainer name (optional)' : 'Seu nome de treinador (opcional)'}
              </label>
              <input
                id="support-name"
                type="text"
                value={name}
                maxLength={32}
                onChange={(e) => setName(e.target.value)}
                placeholder="Red"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor="support-contact">
                {en ? 'Your Discord or e-mail *' : 'Seu Discord ou e-mail *'}
              </label>
              <input
                id="support-contact"
                type="text"
                value={contact}
                maxLength={80}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder={en ? 'discorduser or you@email.com' : 'usuario discord ou voce@email.com'}
                className={inputClass}
                required
              />
            </div>

            {kind === 'doacao' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor="support-amount">
                  {en ? 'How much? (optional — agreed on the contact)' : 'Quanto quer doar? (opcional — combinamos no contato)'}
                </label>
                <input
                  id="support-amount"
                  type="text"
                  value={amount}
                  maxLength={32}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={en ? 'e.g. R$ 5,00' : 'ex.: R$ 5,00'}
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor="support-message">
                {en ? 'Message (optional)' : 'Mensagem (opcional)'}
              </label>
              <textarea
                id="support-message"
                value={message}
                maxLength={500}
                rows={3}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={en ? 'Tell the dev what you think of the game...' : 'Conta pro DEV o que achou do jogo...'}
                className={`${inputClass} min-h-[64px] resize-y`}
              />
            </div>

            {status === 'error' && errorText && (
              <p className="text-xs font-semibold text-rose-300 bg-rose-950/45 border border-rose-800/60 px-3 py-2 rounded-lg">
                {errorText}
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="min-h-[48px] w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {status === 'sending'
                ? en
                  ? 'Sending...'
                  : 'Enviando...'
                : kind === 'doacao'
                  ? en
                    ? 'Send to the dev 💌'
                    : 'Enviar pro DEV 💌'
                  : en
                    ? 'Send message 💌'
                    : 'Enviar mensagem 💌'}
            </button>
            <p className="text-[10px] text-slate-500 text-center leading-relaxed">
              {en
                ? 'Only the dev reads these messages. No spam, no charges here.'
                : 'Só o DEV lê essas mensagens. Sem spam, nada é cobrado aqui.'}
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
