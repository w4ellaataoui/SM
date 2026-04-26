import { Alert, Typography } from 'antd';
import dayjs from 'dayjs';
// importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
// importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import { formatClassName, rtl } from '../../utils/helpers';
// importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';

// Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
// Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export function ClassCalendar() {
  const [schoolData, setSchoolData] = useState<any>();
  const [trimester, setTrimester] = useState();
  const [noData, setNoData] = useState(false);
  function groupExamsByLevelSubjectId(exams: any[]) {
    const groupedExams: any[] = [];
    const seenLevelSubjectIds = new Set();

    exams.forEach((exam) => {
      if (seenLevelSubjectIds.has(exam.levelSubjectId)) {
        // Find the exam already in the groupedExams array
        const existingExam = groupedExams.find(
          (e) => e.levelSubjectId === exam.levelSubjectId,
        );
        // Add the current exam as the secondExam
        existingExam.secondExam = exam;
      } else {
        // Add the current exam to the groupedExams array
        groupedExams.push(exam);
        seenLevelSubjectIds.add(exam.levelSubjectId);
      }
    });

    return groupedExams;
  }
  function printPDF(classes: []) {
    // Specifying the fonts which we are going to use in our PDF
    pdfMake.fonts = {
      Arial: {
        normal: 'Arial.ttf',
        bold: 'Arial-Bold.ttf',
        italics: 'Arial.ttf',
        bolditalics: 'Arial-Bold.ttf',
      },
      Amiri: {
        normal: 'Amiri.ttf',
        bold: 'Amiri-Bold.ttf',
      },
    };
    // Defining the text which we need to include in our PDF
    const docDefinition: TDocumentDefinitions = {
      info: { title: 'رزنامة الفروض التأليفية' },
      pageSize: 'A4',
      language: 'arabe',
      // Specifying content of our file
      content: classes
        .map((currentClass: any, index) => {
          return [
            {
              columns: [
                {
                  style: 'header',
                  width: '*',
                  alignment: 'left',
                  stack: [
                    {
                      text: rtl(
                        `السنة الدراسية: ${dayjs(schoolData?.academicYear?.[1]).format('YYYY')}/${dayjs(schoolData?.academicYear?.[0]).format('YYYY')}`,
                      ),
                      alignment: 'center',
                    },
                    {
                      text: rtl(trimester || ''),
                      alignment: 'center',
                    },
                  ],
                },
                {
                  width: '*',
                  text: '',
                },
                {
                  alignment: 'center',
                  style: 'header',
                  width: 'auto',
                  stack: [
                    { alignement: 'center', text: rtl('وزارة التربية') },
                    {
                      alignement: 'center',
                      text: rtl(
                        `المندوبية الجهوية للتربية ب${schoolData?.comission}`,
                      ),
                    },
                    {
                      alignement: 'center',
                      text: rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
                    },
                  ],
                },
              ],
            },
            { text: rtl('رزنامة الفروض التأليفية'), style: 'title' },
            {
              text: formatClassName(currentClass.name),
              style: ['subtitle'],
            },

            {
              width: 'auto',
              alignment: 'center',
              style: 'table',
              table: {
                widths: currentClass.divided
                  ? [40, 40, 40, 60, '*', '*']
                  : [40, 40, 40, '*', '*'],
                body: [
                  [
                    {
                      text: 'القاعة',
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                    {
                      text: 'إلى',
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                    {
                      text: 'من بداية ',
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                    ...(currentClass.divided
                      ? [
                          {
                            text: 'الفوج',
                            style: 'tableHeader',
                            alignment: 'center',
                          },
                        ]
                      : []),
                    {
                      text: 'الامتحان مادة ',
                      style: 'tableHeader',
                    },
                    {
                      text: 'اليوم',
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                  ],
                  ...Object.entries(currentClass.exams)
                    .map(([day, exams]: [any, any]) => {
                      const totalRows = exams.reduce(
                        (acc: number, e: any) => acc + (e.secondExam ? 2 : 1),
                        0,
                      );
                      const firstHasSecond = !!exams[0].secondExam;
                      return [
                        [
                          [
                            exams[0].classroom?.name || '',
                            dayjs.utc(exams[0].endDate).format('HH:mm'),
                            dayjs.utc(exams[0].startDate).format('HH:mm'),
                            ...(currentClass.divided
                              ? [firstHasSecond ? '1 الفوج' : '']
                              : []),
                            {
                              rowSpan: firstHasSecond ? 2 : 1,
                              text: `${
                                rtl(exams[0].LevelSubject?.Subject?.name) || ''
                              }`,
                              alignement: 'right',
                            },
                            {
                              style: ['bold'],
                              rowSpan: totalRows,
                              text: `${Array(Math.floor(totalRows / 2))
                                .fill(
                                  `
                                    `,
                                )
                                .join('')} ${day}`,
                            },
                          ],
                          ...(firstHasSecond
                            ? [
                                [
                                  exams[0].secondExam.classroom?.name || '',
                                  dayjs
                                    .utc(exams[0].secondExam.endDate)
                                    .format('HH:mm'),
                                  dayjs
                                    .utc(exams[0].secondExam.startDate)
                                    .format('HH:mm'),
                                  '2' + ' ' + 'الفوج',
                                  '',
                                  '',
                                ],
                              ]
                            : []),
                        ].concat(
                          ...exams.slice(1).map((exam: any) => {
                            const hasSecond = !!exam.secondExam;
                            return [
                              [
                                exam.classroom?.name || '',
                                dayjs.utc(exam.endDate).format('HH:mm'),
                                dayjs.utc(exam.startDate).format('HH:mm'),
                                ...(currentClass.divided
                                  ? [hasSecond ? '1 الفوج ' : '']
                                  : []),
                                {
                                  rowSpan: hasSecond ? 2 : 1,
                                  text: `${
                                    rtl(exam.LevelSubject?.Subject?.name) || ''
                                  }`,
                                },
                                '',
                              ],
                            ].concat(
                              hasSecond
                                ? [
                                    [
                                      exam.secondExam.classroom?.name || '',
                                      dayjs
                                        .utc(exam.secondExam.endDate)
                                        .format('HH:mm'),
                                      dayjs
                                        .utc(exam.secondExam.startDate)
                                        .format('HH:mm'),
                                      ' 2 الفوج',
                                      '',
                                      '',
                                    ],
                                  ]
                                : [],
                            );
                          }),
                        ),
                      ];
                    })
                    .reduce((accumulator, currentValue) => {
                      return accumulator.concat(currentValue);
                    }, [])
                    .reduce((accumulator, currentValue) => {
                      return accumulator.concat(currentValue);
                    }, []),
                ],
              },
            },
            {
              text: 'التوصيات:',
              style: ['notice', 'underline', 'bold'],
            },
            {
              type: 'none',
              style: ['list'],
              ul: [
                rtl(
                  '* ' +
                    'الحضور قبل 15 دق من الوقت الفعلي لموعد إنطلاق الفروض.',
                ),
                rtl(
                  '* جلب كل الأدوات اللازمة للعمل - عدم مغادرة قاعة الامتحان خلال إجراء الامتحان.',
                ),
                rtl(
                  '* عند تسليم ورقة التحرير إلى الأستاذ)ة( المراقب)ة( يجب الإمضاء على ورقة الحضور قبل مغادرة قاعة الامتحان.',
                ),
                rtl('* مغادرة المعهد عند انتهاء الاختبار.'),
              ],
            },
            {
              text: rtl('الغش فالامتحان:'),
              style: ['notice', 'underline', 'bold'],
            },
            {
              type: 'none',
              style: ['list'],
              ul: [
                rtl(
                  'أ- محاولة الغش أو الغش الموصوف: إسناد صفر في الاختبار، إحالة على مجلس التربية الذي يقرر الرفت المؤقت',
                ),
                rtl(' من المؤسسة التربوية.'),
                rtl(
                  'ب- العودة إلى الغش أو محاولته: الرفت النهائي من المؤسسة التربوية.',
                ),
                rtl(
                  'ج- يمنع التوجه إلى قاعة الامتحان بأي جهاز إلكتروني أو وسيلة إتصال و كل مخالف لهذه التوصيات يعرض نفسه',
                ),
                rtl('لاجراءت الغش.'),
              ],
            },
            {
              text: ')ة( ' + 'المدير',
              style: ['signature'],
            },
            index === Object.entries(classes).length - 1
              ? {}
              : {
                  text: '',
                  pageBreak: 'after',
                },
          ];
        })
        .flat() as Content,
      // Specifying our imported font as default style
      defaultStyle: {
        font: 'Arial',
        fontSize: 12,
      },
      styles: {
        header: {
          font: 'Amiri',
          lineHeight: 0.8,
          bold: true,
        },
        title: {
          fontSize: 22,
          marginTop: 10,
          marginBottom: 5,
          alignment: 'center',
          font: 'Amiri',
          bold: true,
        },
        subtitle: {
          fontSize: 11,
          alignment: 'center',
          font: 'Arial',
          bold: true,
        },
        bold: {
          bold: true,
        },
        underline: {
          decoration: 'underline',
        },
        notice: {
          fontSize: 17,
          alignment: 'right',
          font: 'Arial',
          marginBottom: 5,
        },
        table: {
          font: 'Arial',
          marginTop: 10,
          marginBottom: 15,
          fontSize: 12,
        },
        tableHeader: {
          fontSize: 12,
        },
        list: {
          alignment: 'right',
          lineHeight: 1.2,
          fontSize: 12,
          marginBottom: 20,
          bold: true,
        },
        signature: {
          alignment: 'left',
          fontSize: 14,
          marginLeft: 50,
          marginBottom: 30,
          bold: true,
          font: 'Amiri',
        },
        footer: {
          fontSize: 11,
          alignment: 'right',
        },
        received: {
          marginRight: 20,
        },
      },
    };
    // Creating pdf with pdfmake and downloading it
    //
    const pdfDocGenerator = pdfMake.createPdf(docDefinition);

    pdfDocGenerator.getDataUrl((dataUrl) => {
      const targetElement = document.querySelector('#pdf-container');
      if (targetElement?.hasChildNodes()) return;
      const iframe = document.createElement('iframe');
      iframe.src = dataUrl;
      targetElement?.appendChild(iframe);
    });
  }
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-classes-exams');
    window.electron.ipcRenderer.on('fetched-classes-exams', (res: any) => {
      if (res?.data.length) {
        const formattedData = res.data.map((currentClass: any) => {
          if (!currentClass.divided) return currentClass;
          Object.keys(currentClass.exams).forEach((day) => {
            const groupedExams = groupExamsByLevelSubjectId(
              currentClass.exams[day],
            );
            currentClass.exams[day] = groupedExams;
          });
          return currentClass;
        });
        printPDF(formattedData);
      } else {
        setNoData(true);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-classes-exams');
    };
  }, [schoolData, trimester]);
  useEffect(() => {
    const schoolData = window.electron.store.get('school');
    const trimester = window.electron.store.get('trimester');
    setSchoolData(schoolData);
    setTrimester(trimester);
  }, []);
  return (
    <div>
      <div id="pdf-container" />
      {noData && (
        <Alert
          type="warning"
          message={<Typography.Text strong>لا توجد معطيات</Typography.Text>}
          showIcon
          description="قم ببرمجة حصص المراقبة أولاً"
        />
      )}
    </div>
  );
}
