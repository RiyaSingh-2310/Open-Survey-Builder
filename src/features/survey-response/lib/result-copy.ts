/**
 * Translated copy for the respondent result pages (completed, terminated, over quota, quality termination,
 * closed). Texts typed by the survey author (custom thank-you / termination / closed messages) are never
 * translated automatically; only the built-in defaults are.
 */

export type ResultOutcome = 'completed' | 'terminated' | 'over_quota' | 'quality' | 'closed';

export interface OutcomeCopy {
  title: string;
  message: string;
}

export interface ResultCopy {
  outcomes: Record<ResultOutcome, OutcomeCopy>;
  closeHint: string;
  reference: string;
  continueButton: string;
  previewBack: string;
}

export const SUPPORTED_RESULT_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'ja', label: '日本語' },
  { code: 'ar', label: 'العربية' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
  { code: 'zh', label: '中文' },
  { code: 'it', label: 'Italiano' },
] as const;

export type ResultLocale = (typeof SUPPORTED_RESULT_LOCALES)[number]['code'];

const COPY: Record<ResultLocale, ResultCopy> = {
  en: {
    outcomes: {
      completed: {
        title: 'Your survey has been completed.',
        message: 'Thank you for sharing your answers. Your response has been recorded.',
      },
      terminated: {
        title: 'Your survey has been terminated.',
        message: 'Thank you for your time. You are not able to continue this survey.',
      },
      over_quota: {
        title: 'The survey has reached its response limit.',
        message: 'Thank you for your interest. No further responses can be accepted.',
      },
      quality: {
        title: 'Your survey session has ended.',
        message: 'Thank you for your time. This session can no longer be continued.',
      },
      closed: {
        title: 'This survey is currently closed.',
        message: 'This survey is not accepting responses right now.',
      },
    },
    closeHint: 'You can now close this tab.',
    reference: 'Reference',
    continueButton: 'Continue',
    previewBack: 'Back to the survey (preview only)',
  },
  hi: {
    outcomes: {
      completed: {
        title: 'आपका सर्वे पूरा हो गया है।',
        message: 'अपने उत्तर साझा करने के लिए धन्यवाद। आपका उत्तर दर्ज कर लिया गया है।',
      },
      terminated: {
        title: 'आपका सर्वे समाप्त कर दिया गया है।',
        message: 'आपके समय के लिए धन्यवाद। आप इस सर्वे को आगे जारी नहीं रख सकते।',
      },
      over_quota: {
        title: 'सर्वे अपनी उत्तर सीमा तक पहुँच गया है।',
        message: 'आपकी रुचि के लिए धन्यवाद। अब और उत्तर स्वीकार नहीं किए जा सकते।',
      },
      quality: {
        title: 'आपका सर्वे सत्र समाप्त हो गया है।',
        message: 'आपके समय के लिए धन्यवाद। यह सत्र अब जारी नहीं रखा जा सकता।',
      },
      closed: {
        title: 'यह सर्वे अभी बंद है।',
        message: 'यह सर्वे इस समय उत्तर स्वीकार नहीं कर रहा है।',
      },
    },
    closeHint: 'अब आप इस टैब को बंद कर सकते हैं।',
    reference: 'संदर्भ',
    continueButton: 'जारी रखें',
    previewBack: 'सर्वे पर वापस जाएँ (केवल पूर्वावलोकन)',
  },
  de: {
    outcomes: {
      completed: {
        title: 'Ihre Umfrage wurde abgeschlossen.',
        message: 'Vielen Dank für Ihre Antworten. Ihre Rückmeldung wurde gespeichert.',
      },
      terminated: {
        title: 'Ihre Umfrage wurde beendet.',
        message: 'Vielen Dank für Ihre Zeit. Sie können diese Umfrage nicht fortsetzen.',
      },
      over_quota: {
        title: 'Die Umfrage hat ihr Antwortlimit erreicht.',
        message: 'Vielen Dank für Ihr Interesse. Weitere Antworten können nicht angenommen werden.',
      },
      quality: {
        title: 'Ihre Umfragesitzung wurde beendet.',
        message: 'Vielen Dank für Ihre Zeit. Diese Sitzung kann nicht fortgesetzt werden.',
      },
      closed: {
        title: 'Diese Umfrage ist derzeit geschlossen.',
        message: 'Diese Umfrage nimmt im Moment keine Antworten an.',
      },
    },
    closeHint: 'Sie können diesen Tab jetzt schließen.',
    reference: 'Referenz',
    continueButton: 'Weiter',
    previewBack: 'Zurück zur Umfrage (nur Vorschau)',
  },
  fr: {
    outcomes: {
      completed: {
        title: 'Votre enquête est terminée.',
        message: 'Merci d’avoir partagé vos réponses. Votre participation a bien été enregistrée.',
      },
      terminated: {
        title: 'Votre enquête a été interrompue.',
        message: 'Merci pour votre temps. Vous ne pouvez pas poursuivre cette enquête.',
      },
      over_quota: {
        title: 'L’enquête a atteint sa limite de réponses.',
        message: 'Merci de votre intérêt. Aucune autre réponse ne peut être acceptée.',
      },
      quality: {
        title: 'Votre session d’enquête est terminée.',
        message: 'Merci pour votre temps. Cette session ne peut plus être poursuivie.',
      },
      closed: {
        title: 'Cette enquête est actuellement fermée.',
        message: 'Cette enquête n’accepte pas de réponses pour le moment.',
      },
    },
    closeHint: 'Vous pouvez maintenant fermer cet onglet.',
    reference: 'Référence',
    continueButton: 'Continuer',
    previewBack: 'Retour à l’enquête (aperçu uniquement)',
  },
  ja: {
    outcomes: {
      completed: {
        title: 'アンケートが完了しました。',
        message: 'ご回答いただきありがとうございます。回答は記録されました。',
      },
      terminated: {
        title: 'アンケートは終了しました。',
        message: 'お時間をいただきありがとうございました。このアンケートは続行できません。',
      },
      over_quota: {
        title: 'アンケートは回答数の上限に達しました。',
        message: 'ご関心をお寄せいただきありがとうございます。これ以上の回答は受け付けできません。',
      },
      quality: {
        title: 'アンケートのセッションが終了しました。',
        message: 'お時間をいただきありがとうございました。このセッションは続行できません。',
      },
      closed: {
        title: 'このアンケートは現在受け付けを終了しています。',
        message: 'このアンケートは現在、回答を受け付けていません。',
      },
    },
    closeHint: 'このタブを閉じていただいて問題ありません。',
    reference: '参照番号',
    continueButton: '続ける',
    previewBack: 'アンケートに戻る（プレビューのみ）',
  },
  ar: {
    outcomes: {
      completed: {
        title: 'لقد اكتمل الاستبيان الخاص بك.',
        message: 'شكرًا لمشاركتك إجاباتك. تم تسجيل ردك.',
      },
      terminated: {
        title: 'تم إنهاء الاستبيان الخاص بك.',
        message: 'شكرًا لوقتك. لا يمكنك متابعة هذا الاستبيان.',
      },
      over_quota: {
        title: 'وصل الاستبيان إلى الحد الأقصى لعدد الردود.',
        message: 'شكرًا لاهتمامك. لا يمكن قبول المزيد من الردود.',
      },
      quality: {
        title: 'انتهت جلسة الاستبيان الخاصة بك.',
        message: 'شكرًا لوقتك. لم يعد بالإمكان متابعة هذه الجلسة.',
      },
      closed: {
        title: 'هذا الاستبيان مغلق حاليًا.',
        message: 'هذا الاستبيان لا يقبل الردود في الوقت الحالي.',
      },
    },
    closeHint: 'يمكنك الآن إغلاق علامة التبويب هذه.',
    reference: 'المرجع',
    continueButton: 'متابعة',
    previewBack: 'العودة إلى الاستبيان (للمعاينة فقط)',
  },
  es: {
    outcomes: {
      completed: {
        title: 'Tu encuesta se ha completado.',
        message: 'Gracias por compartir tus respuestas. Hemos registrado tu participación.',
      },
      terminated: {
        title: 'Tu encuesta ha finalizado.',
        message: 'Gracias por tu tiempo. No puedes continuar con esta encuesta.',
      },
      over_quota: {
        title: 'La encuesta ha alcanzado su límite de respuestas.',
        message: 'Gracias por tu interés. Ya no se pueden aceptar más respuestas.',
      },
      quality: {
        title: 'Tu sesión de la encuesta ha terminado.',
        message: 'Gracias por tu tiempo. Esta sesión ya no puede continuar.',
      },
      closed: {
        title: 'Esta encuesta está cerrada en este momento.',
        message: 'Esta encuesta no está aceptando respuestas ahora mismo.',
      },
    },
    closeHint: 'Ya puedes cerrar esta pestaña.',
    reference: 'Referencia',
    continueButton: 'Continuar',
    previewBack: 'Volver a la encuesta (solo vista previa)',
  },
  pt: {
    outcomes: {
      completed: {
        title: 'A sua pesquisa foi concluída.',
        message: 'Obrigado por partilhar as suas respostas. A sua participação foi registada.',
      },
      terminated: {
        title: 'A sua pesquisa foi encerrada.',
        message: 'Obrigado pelo seu tempo. Não pode continuar esta pesquisa.',
      },
      over_quota: {
        title: 'A pesquisa atingiu o limite de respostas.',
        message: 'Obrigado pelo seu interesse. Já não é possível aceitar mais respostas.',
      },
      quality: {
        title: 'A sua sessão da pesquisa terminou.',
        message: 'Obrigado pelo seu tempo. Esta sessão já não pode continuar.',
      },
      closed: {
        title: 'Esta pesquisa está fechada neste momento.',
        message: 'Esta pesquisa não está a aceitar respostas neste momento.',
      },
    },
    closeHint: 'Já pode fechar este separador.',
    reference: 'Referência',
    continueButton: 'Continuar',
    previewBack: 'Voltar à pesquisa (apenas pré-visualização)',
  },
  zh: {
    outcomes: {
      completed: {
        title: '您的问卷已完成。',
        message: '感谢您分享回答，您的回复已记录。',
      },
      terminated: {
        title: '您的问卷已终止。',
        message: '感谢您抽出时间。您无法继续完成本问卷。',
      },
      over_quota: {
        title: '本问卷已达到回复上限。',
        message: '感谢您的关注。目前无法再接受新的回复。',
      },
      quality: {
        title: '您的问卷会话已结束。',
        message: '感谢您抽出时间。本次会话无法继续。',
      },
      closed: {
        title: '本问卷目前已关闭。',
        message: '本问卷当前不接受回复。',
      },
    },
    closeHint: '您现在可以关闭此标签页。',
    reference: '编号',
    continueButton: '继续',
    previewBack: '返回问卷（仅预览）',
  },
  it: {
    outcomes: {
      completed: {
        title: 'Il sondaggio è stato completato.',
        message: 'Grazie per aver condiviso le tue risposte. La partecipazione è stata registrata.',
      },
      terminated: {
        title: 'Il sondaggio è stato interrotto.',
        message: 'Grazie per il tempo dedicato. Non puoi continuare questo sondaggio.',
      },
      over_quota: {
        title: 'Il sondaggio ha raggiunto il limite di risposte.',
        message: 'Grazie per l’interesse. Non è possibile accettare altre risposte.',
      },
      quality: {
        title: 'La sessione del sondaggio è terminata.',
        message: 'Grazie per il tempo dedicato. Questa sessione non può continuare.',
      },
      closed: {
        title: 'Questo sondaggio è attualmente chiuso.',
        message: 'Questo sondaggio al momento non accetta risposte.',
      },
    },
    closeHint: 'Ora puoi chiudere questa scheda.',
    reference: 'Riferimento',
    continueButton: 'Continua',
    previewBack: 'Torna al sondaggio (solo anteprima)',
  },
};

const isSupported = (code: string): code is ResultLocale => code in COPY;

/** `en-GB`, `IT_it`, ` fr ` … → a supported base language, or 'en'. */
export const resolveResultLocale = (...candidates: Array<string | null | undefined>): ResultLocale => {
  for (const candidate of candidates) {
    const base = candidate?.toLowerCase().trim().split(/[-_]/)[0];
    if (base && isSupported(base)) {
      return base;
    }
  }
  return 'en';
};

export const getResultCopy = (locale: ResultLocale): ResultCopy => COPY[locale] ?? COPY.en;

export const isRtlResultLocale = (locale: ResultLocale): boolean => locale === 'ar';

export const resultFontFamily = (locale: ResultLocale): string => {
  if (locale === 'ar') return '"Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
  if (locale === 'ja') return '"Noto Sans JP", "Hiragino Sans", sans-serif';
  if (locale === 'zh') return '"Noto Sans SC", "PingFang SC", sans-serif';
  if (locale === 'hi') return '"Noto Sans Devanagari", "Nirmala UI", sans-serif';
  return 'var(--survey-font-heading, inherit)';
};

/**
 * Returns the author's own text when one was written, and the translated built-in text when the
 * field is empty or still carries one of the English defaults.
 */
export const pickOutcomeText = (
  authored: string | undefined,
  translated: string,
  englishDefaults: string[],
): string => {
  const value = authored?.trim() ?? '';
  if (!value || englishDefaults.some((candidate) => candidate.toLowerCase() === value.toLowerCase())) {
    return translated;
  }
  return value;
};
