export const SECTIONS = [
  {
    title: 'פרטי העסק',
    fields: [
      { name: 'business', label: 'שם העסק', type: 'text', required: true, autoComplete: 'organization' },
      { name: 'contact', label: 'איש קשר', type: 'text', required: true, autoComplete: 'name' },
      { name: 'phone', label: 'טלפון', type: 'tel', required: true, autoComplete: 'tel', ltr: true },
      { name: 'email', label: 'אימייל', type: 'email', required: true, autoComplete: 'email', ltr: true },
      { name: 'website', label: 'אתר או עמוד עסקי קיים', type: 'text', ltr: true, wide: true },
      { name: 'about', label: 'בכמה מילים, מה העסק עושה?', type: 'textarea' }
    ]
  },
  {
    title: 'מטרת האפליקציה',
    fields: [
      { name: 'goal', label: 'מה האפליקציה צריכה לעשות? איזו בעיה היא פותרת?', type: 'textarea' },
      { name: 'success', label: 'איך תדעו שהפרויקט הצליח?', type: 'textarea' },
      { name: 'existing', label: 'יש היום פתרון קיים?', type: 'radio', options: ['אין, עובדים ידנית', 'אקסל או וואטסאפ', 'יש מערכת וצריך להחליף אותה', 'יש מערכת וצריך לשדרג אותה'] }
    ]
  },
  {
    title: 'המשתמשים',
    fields: [
      { name: 'users', label: 'מי ישתמש באפליקציה?', type: 'checks', options: ['לקוחות פרטיים', 'לקוחות עסקיים', 'עובדי העסק', 'מנהלים', 'ספקים או שותפים'] },
      { name: 'volume', label: 'כמה משתמשים צפויים בשנה הראשונה?', type: 'radio', options: ['עד 100', '100 עד 1,000', '1,000 עד 10,000', 'יותר מ-10,000', 'עדיין לא ידוע'] },
      { name: 'languages', label: 'באילו שפות?', type: 'checks', options: ['עברית', 'ערבית', 'אנגלית', 'רוסית'] }
    ]
  },
  {
    title: 'פלטפורמה',
    fields: [
      { name: 'platform', label: 'איפה האפליקציה צריכה לעבוד?', type: 'checks', options: ['אתר / אפליקציית ווב', 'אייפון (iOS)', 'אנדרואיד', 'מערכת ניהול פנימית', 'לא בטוח, אשמח להמלצה'] }
    ]
  },
  {
    title: 'פיצ׳רים',
    fields: [
      { name: 'features', label: 'מה צריך להיות באפליקציה?', type: 'checks', options: ['הרשמה והתחברות', 'תשלומים אונליין', 'הזמנת תורים / יומן', 'קטלוג מוצרים או שירותים', 'עגלת קניות והזמנות', 'התראות (Push / SMS / וואטסאפ)', 'צ׳אט או הודעות', 'מפות ומיקום', 'העלאת קבצים ותמונות', 'דוחות וסטטיסטיקות', 'פאנל ניהול', 'צ׳אטבוט AI'] },
      { name: 'featuresOther', label: 'פיצ׳רים נוספים שלא ברשימה', type: 'textarea' },
      { name: 'must', label: 'שלושת הדברים שחייבים להיות בגרסה הראשונה', type: 'textarea' }
    ]
  },
  {
    title: 'חיבורים למערכות אחרות',
    fields: [
      { name: 'integrations', label: 'לאילו מערכות צריך להתחבר?', type: 'checks', options: ['חשבוניות (חשבונית ירוקה, iCount וכד׳)', 'סליקת אשראי', 'CRM', 'וואטסאפ עסקי', 'Google Calendar / יומן', 'מלאי / ERP', 'דיוור (מייל / SMS)', 'אין צורך'] },
      { name: 'integrationsOther', label: 'מערכת אחרת', type: 'text', wide: true }
    ]
  },
  {
    title: 'עיצוב',
    fields: [
      { name: 'brand', label: 'יש לכם מיתוג קיים?', type: 'radio', options: ['יש לוגו וצבעים', 'יש לוגו בלבד', 'אין, צריך מיתוג'] },
      { name: 'style', label: 'איזה סגנון מתאים לכם?', type: 'checks', options: ['נקי ומינימליסטי', 'צבעוני ושמח', 'יוקרתי', 'טכנולוגי', 'חם ואישי'] },
      { name: 'inspiration', label: 'אתרים או אפליקציות שאתם אוהבים (קישורים)', type: 'textarea' }
    ]
  },
  {
    title: 'לוח זמנים',
    fields: [
      { name: 'timeline', label: 'מתי תרצו לעלות לאוויר?', type: 'radio', options: ['כמה שיותר מהר', 'תוך חודש עד חודשיים', 'תוך 3 עד 4 חודשים', 'גמיש'] },
      { name: 'deadline', label: 'יש תאריך יעד מחייב?', type: 'text', wide: true }
    ]
  },
  {
    title: 'אחרי ההשקה',
    fields: [
      { name: 'maintenance', label: 'תרצו ליווי ותחזוקה שוטפת?', type: 'radio', options: ['כן, כולל אחסון, גיבויים ועדכונים', 'רק תיקונים לפי הצורך', 'עדיין לא ידוע'] },
      { name: 'content', label: 'מי יעדכן את התוכן?', type: 'radio', options: ['אנחנו, בעצמנו', 'DevUltra', 'עוד לא החלטנו'] },
      { name: 'growth', label: 'לאן תרצו שהמוצר יגיע בעוד שנה?', type: 'textarea' }
    ]
  },
  {
    title: 'משהו נוסף',
    fields: [
      { name: 'notes', label: 'כל דבר שחשוב שאדע', type: 'textarea' },
      { name: 'reply', label: 'איך נוח לכם שאחזור אליכם?', type: 'radio', options: ['וואטסאפ', 'טלפון', 'מייל'] }
    ]
  }
]

export const FIELDS = SECTIONS.flatMap((s) => s.fields)
