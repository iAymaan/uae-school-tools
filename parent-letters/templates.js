export function whatsappDrafts(form, topic, greeting) {
  const sign = (...parts) => parts.map(x => x.trim()).filter(Boolean).join(' · ');
  const build = (heading, line, note, end, signature) =>
    [heading, line, note.trim(), [end, signature].filter(Boolean).join('\n')].join('\n\n');
  return {
    ar: build('السلام عليكم،', `${topic[0]}: ${greeting[0]} ${form.student.trim()}.`,
      form.note, 'شكرًا لتعاونكم.', sign(form.teacher,form.school)),
    en: build('Hello,', `${topic[1]}: ${greeting[1]} ${form.studentEn.trim()}.`,
      form.noteEn, 'Thank you for your support.', sign(form.teacherEn,form.schoolEn))
  };
}
