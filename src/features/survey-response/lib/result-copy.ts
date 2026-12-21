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
  { code: 'it', label: 'Italiano' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'hi', label: 'हिन्दी' },
] as const;

export type ResultLocale = (typeof SUPPORTED_RESULT_LOCALES)[number]['code'];

const COPY: Record<ResultLocale, ResultCopy> = {
  en: {
    outcomes: {
      completed: {
        title: 'Survey completed',
        message: 'Thank you! Your response has been recorded.',
      },
      terminated: {
        title: 'Survey ended',
        message: 'Thank you for your time. Based on your answers you are not eligible to continue this survey.',
      },
      over_quota: {
        title: 'Quota reached',
        message: 'Thank you for your interest. We have already received all the responses we need for your group.',
      },
      quality: {
        title: 'Survey ended',
        message: 'Your responses did not pass our quality checks, so we have ended the survey. Thank you for your time.',
      },
      closed: {
        title: 'Survey closed',
        message: 'This survey is no longer accepting responses.',
      },
    },
    closeHint: 'You can now close this tab.',
    reference: 'Reference',
    continueButton: 'Continue',
    previewBack: 'Back to the survey (preview only)',
  },
  it: {
    outcomes: {
      completed: {
        title: 'Sondaggio completato',
        message: 'Grazie! La tua risposta è stata registrata.',
      },
      terminated: {
        title: 'Sondaggio terminato',
        message: 'Grazie per il tuo tempo. In base alle tue risposte non puoi continuare questo sondaggio.',
      },
      over_quota: {
        title: 'Quota raggiunta',
        message: 'Grazie per il tuo interesse. Abbiamo già ricevuto tutte le risposte necessarie per il tuo gruppo.',
      },
      quality: {
        title: 'Sondaggio terminato',
        message: 'Le tue risposte non hanno superato i nostri controlli di qualità, quindi abbiamo concluso il sondaggio. Grazie per il tuo tempo.',
      },
      closed: {
        title: 'Sondaggio chiuso',
        message: 'Questo sondaggio non accetta più risposte.',
      },
    },
    closeHint: 'Ora puoi chiudere questa scheda.',
    reference: 'Riferimento',
    continueButton: 'Continua',
    previewBack: 'Torna al sondaggio (solo anteprima)',
  },
  es: {
    outcomes: {
      completed: {
        title: 'Encuesta completada',
        message: '¡Gracias! Hemos registrado tu respuesta.',
      },
      terminated: {
        title: 'Encuesta finalizada',
        message: 'Gracias por tu tiempo. Según tus respuestas, no cumples los requisitos para continuar con esta encuesta.',
      },
      over_quota: {
        title: 'Cuota completa',
        message: 'Gracias por tu interés. Ya hemos recibido todas las respuestas que necesitamos para tu grupo.',
      },
      quality: {
        title: 'Encuesta finalizada',
        message: 'Tus respuestas no superaron nuestros controles de calidad, por lo que hemos finalizado la encuesta. Gracias por tu tiempo.',
      },
      closed: {
        title: 'Encuesta cerrada',
        message: 'Esta encuesta ya no acepta respuestas.',
      },
    },
    closeHint: 'Ya puedes cerrar esta pestaña.',
    reference: 'Referencia',
    continueButton: 'Continuar',
    previewBack: 'Volver a la encuesta (solo vista previa)',
  },
  fr: {
    outcomes: {
      completed: {
        title: 'Enquête terminée',
        message: 'Merci ! Votre réponse a bien été enregistrée.',
      },
      terminated: {
        title: 'Enquête terminée',
        message: 'Merci pour votre temps. D’après vos réponses, vous ne pouvez pas poursuivre cette enquête.',
      },
      over_quota: {
        title: 'Quota atteint',
        message: 'Merci de votre intérêt. Nous avons déjà reçu toutes les réponses nécessaires pour votre groupe.',
      },
      quality: {
        title: 'Enquête terminée',
        message: 'Vos réponses n’ont pas passé nos contrôles de qualité ; nous avons donc mis fin à l’enquête. Merci pour votre temps.',
      },
      closed: {
        title: 'Enquête fermée',
        message: 'Cette enquête n’accepte plus de réponses.',
      },
    },
    closeHint: 'Vous pouvez maintenant fermer cet onglet.',
    reference: 'Référence',
    continueButton: 'Continuer',
    previewBack: 'Retour à l’enquête (aperçu uniquement)',
  },
  de: {
    outcomes: {
      completed: {
        title: 'Umfrage abgeschlossen',
        message: 'Vielen Dank! Ihre Antwort wurde gespeichert.',
      },
      terminated: {
        title: 'Umfrage beendet',
        message: 'Vielen Dank für Ihre Zeit. Aufgrund Ihrer Antworten können Sie an dieser Umfrage nicht weiter teilnehmen.',
      },
      over_quota: {
        title: 'Quote erreicht',
        message: 'Vielen Dank für Ihr Interesse. Für Ihre Gruppe haben wir bereits alle benötigten Antworten erhalten.',
      },
      quality: {
        title: 'Umfrage beendet',
        message: 'Ihre Antworten haben unsere Qualitätsprüfung nicht bestanden, daher haben wir die Umfrage beendet. Vielen Dank für Ihre Zeit.',
      },
      closed: {
        title: 'Umfrage geschlossen',
        message: 'Diese Umfrage nimmt keine Antworten mehr an.',
      },
    },
    closeHint: 'Sie können diesen Tab jetzt schließen.',
    reference: 'Referenz',
    continueButton: 'Weiter',
    previewBack: 'Zurück zur Umfrage (nur Vorschau)',
  },
  pt: {
    outcomes: {
      completed: {
        title: 'Pesquisa concluída',
        message: 'Obrigado! A sua resposta foi registada.',
      },
      terminated: {
        title: 'Pesquisa encerrada',
        message: 'Obrigado pelo seu tempo. Com base nas suas respostas, não pode continuar esta pesquisa.',
      },
      over_quota: {
        title: 'Quota atingida',
        message: 'Obrigado pelo seu interesse. Já recebemos todas as respostas de que precisamos para o seu grupo.',
      },
      quality: {
        title: 'Pesquisa encerrada',
        message: 'As suas respostas não passaram nas nossas verificações de qualidade, por isso encerrámos a pesquisa. Obrigado pelo seu tempo.',
      },
      closed: {
        title: 'Pesquisa fechada',
        message: 'Esta pesquisa já não aceita respostas.',
      },
    },
    closeHint: 'Já pode fechar este separador.',
    reference: 'Referência',
    continueButton: 'Continuar',
    previewBack: 'Voltar à pesquisa (apenas pré-visualização)',
  },
  hi: {
    outcomes: {
      completed: {
        title: 'सर्वेक्षण पूरा हुआ',
        message: 'धन्यवाद! आपका उत्तर दर्ज कर लिया गया है।',
      },
      terminated: {
        title: 'सर्वेक्षण समाप्त',
        message: 'आपके समय के लिए धन्यवाद। आपके उत्तरों के आधार पर आप इस सर्वेक्षण को जारी रखने के पात्र नहीं हैं।',
      },
      over_quota: {
        title: 'कोटा पूरा हो चुका है',
        message: 'आपकी रुचि के लिए धन्यवाद। आपके समूह के लिए हमें आवश्यक सभी उत्तर पहले ही मिल चुके हैं।',
      },
      quality: {
        title: 'सर्वेक्षण समाप्त',
        message: 'आपके उत्तर हमारी गुणवत्ता जाँच में सफल नहीं हुए, इसलिए हमने सर्वेक्षण समाप्त कर दिया है। आपके समय के लिए धन्यवाद।',
      },
      closed: {
        title: 'सर्वेक्षण बंद है',
        message: 'यह सर्वेक्षण अब उत्तर स्वीकार नहीं कर रहा है।',
      },
    },
    closeHint: 'अब आप इस टैब को बंद कर सकते हैं।',
    reference: 'संदर्भ',
    continueButton: 'जारी रखें',
    previewBack: 'सर्वेक्षण पर वापस जाएँ (केवल पूर्वावलोकन)',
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

export const getResultCopy = (locale: ResultLocale): ResultCopy => COPY[locale];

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
