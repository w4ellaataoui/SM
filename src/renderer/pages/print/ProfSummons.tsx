//importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
//importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
//importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Alert, Typography } from 'antd';
import { rtl } from '../../utils/helpers';

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const ProfSummons = () => {
  const [schoolData, setSchoolData] = useState<any>();
  const [trimester, setTrimester] = useState();
  const [noData, setNoData] = useState(false);
  function printPDF(profSummons: []) {
    //Specifying the fonts which we are going to use in our PDF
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
    //Defining the text which we need to include in our PDF
    var docDefinition: TDocumentDefinitions = {
      info: { title: 'إستدعاءات الأساتذة' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content: profSummons
        .map((profData: any, index) => {
          const profSurveillance = profData.sessions.reduce(
            (acc: any, session: any) => {
              const startDate = dayjs(session.startDate).format('MM-DD-dddd');
              if (!acc[startDate]) {
                acc[startDate] = [];
              }
              acc[startDate].push(session);
              return acc;
            },
            {},
          );
          return [
            {
              columns: [
                {
                  style: 'header',
                  stack: [
                    ' ',
                    rtl(
                      `السنة الدراسية: ${dayjs(schoolData?.academicYear?.[1]).format('YYYY')}/${dayjs(schoolData?.academicYear?.[0]).format('YYYY')}`,
                    ),
                  ],
                },
                {
                  alignment: 'center',
                  style: 'header',
                  width: 'auto',
                  stack: [
                    rtl('وزارة التربية'),
                    rtl(`المندوبية الجهوية للتربية ب${schoolData?.comission}`),
                    rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
                  ],
                },
              ],
            },
            { text: rtl('إستدعاء لمراقبة الفروض التأليفية'), style: 'title' },
            {
              text: rtl(
                `من مدير)ة( معهد ${schoolData.name} ${schoolData.town}`,
              ),
              style: ['subtitle', 'bold', 'underline', 'arial'],
            },

            {
              stack: [
                rtl(` ${profData.name} `) + rtl(` إلى السيد` + ')ة('),
                rtl(
                  `وبعد، أتشرف باستدعائكـم لمراقبة الفروض التأليفية للأسبوع المغلق لـ` +
                    `${trimester} طبقا للرزنامة التالية:`,
                ),
              ],
              style: 'subtitle',
            },
            {
              columns: [
                {
                  width: '*',
                  text: '',
                },
                {
                  width: 'auto',
                  alignment: 'center',
                  style: 'table',
                  table: {
                    widths: [160, 160, 160],
                    body: [
                      [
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
                        {
                          text: 'اليوم',
                          style: 'tableHeader',
                          alignment: 'center',
                        },
                      ],
                      ...Object.entries(profSurveillance)
                        .map(([day, exams]: [any, any]) =>
                          [
                            [
                              dayjs.utc(exams[0].endDate).format('HH:mm'),
                              dayjs.utc(exams[0].startDate).format('HH:mm'),
                              {
                                rowSpan: exams.length,
                                text: `${Array(exams.length - 1)
                                  .fill(
                                    `
                                  `,
                                  )
                                  .join('')} ${day}`,
                              },
                            ],
                          ].concat(
                            exams
                              .slice(1)
                              .map((exam: any) => [
                                dayjs.utc(exam.endDate).format('HH:mm'),
                                dayjs.utc(exam.startDate).format('HH:mm'),
                                '',
                              ]),
                          ),
                        )
                        .reduce((accumulator, currentValue) => {
                          return accumulator.concat(currentValue);
                        }, []),
                    ],
                  },
                  layout: {
                    paddingTop: function (i: number) {
                      return 3;
                    },
                    paddingBottom: function (i: number) {
                      return 3;
                    },
                  },
                },
              ],
            },
            {
              text: rtl(
                'و عليه فالمرغوب منكم الاطلاع بكل روية على التوصيات التالية و العمل بها بكل دقة',
              ),
              style: ['notice', 'bold', 'underline'],
            },
            {
              type: 'none',
              style: ['list'],
              ol: [
                rtl(
                  '.1 ' +
                    'الحضور قبل 15 دق من بداية الإمتحان أمر مؤكد حفاظا على حسن سير الإمتحانات.',
                ),

                rtl(
                  '.2 ' +
                    'لمزيد إحكام تنظيم الإمتحان يرجى من الزملاء الأساتذة مد الإدارة بنصوص الفروض قبل ثلاث أيام من تاريخ إنجازها',
                ),
                rtl(
                  'و مراجعتها قبل عمليه السحب لتفادي الإشكالات خلال الإمتحان.',
                ),
                rtl(
                  '.3 القيام بالمناداة في بداية الحصّة و التثبت من الحضور و تسجيل الغيابات و الإمضاء.',
                ),
                rtl(
                  '.4 إحباطا لكل محاولات الغش ومن أجل تقييم صحيح لمستوى التلاميذ فإن التزام اليقظة والانتباه أمر مأكد.',
                ),
                rtl(
                  'مع الحرص على تذكبر التلاميذ بعواقب الغش في بداية كل حصة وسحب كل الوثائق منهم مهما كان حجمها أو نوعها',
                ),
                rtl('باستثناء أوراق التحرير.'),
                rtl(
                  '.5 التفرغ الكامل للمراقبة وعدم الانشغال بأي شئ آخر أمر ضروري من أجل إحباط محاولة الغش.',
                ),
                rtl(
                  '.6 التأكد من أن كل تلميذ قد سلم ورقة امتحانه قبل مغادرته للقاعة.',
                ),
                rtl(
                  '.7 عند تسليم أوراق التحرير إلى كتابة الامتحان يرجى من الزميل الأستاذ عدها للتأكد من أنها مطابقة لعدد التلاميذ بالقسم',
                ),
                rtl(' والإدارة لا تتحمل مسؤولية أي نقص بعد ذلك.'),
                {
                  text: [
                    {
                      text: rtl(
                        'لايعتبر التخلف شرعيا إلا إذا كان مؤيدا بشهادة طبية تقدّم في الأجال القانوني.',
                      ),
                    },
                    {
                      text: rtl('.8 تسوية الغيابات:'),
                      style: ['underline'],
                    },
                  ],
                },
                rtl(
                  '-  إمضاء الأساتذة الإحتياطيون على ورقة الحضور قبل مغادرة مركز الإمتحان وكلّ تخلف عن الإمضاء يسوّى بوثيقة طبية',
                ),
              ],
            },
            {
              stack: [
                {
                  text: ' الـــســلام و',
                },
                {
                  text: 'الــمـديــــر' + ')ة(',
                },
              ],
              style: ['signature'],
            },
            {
              style: ['footer'],
              stack: [
                {
                  text: '....................................................................................................................................................................',
                },
                {
                  text: rtl(
                    'تسلمت الأصل بتاريخ:..............................................................................................................................',
                  ),
                  style: ['received'],
                },
                {
                  text: rtl(
                    'الاسم و اللقب:   ................................................................................................................................',
                  ),
                  style: ['received'],
                },
              ],
            },
            { style: ['signature'], text: 'الإمضاء' },
            index === profSummons.length - 1
              ? {}
              : {
                  text: '',
                  pageBreak: 'after',
                },
          ];
        })
        .flat() as Content,
      //Specifying our imported font as default style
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
          fontSize: 24,
          marginTop: 10,
          marginBottom: 15,
          alignment: 'center',
          bold: true,
        },
        subtitle: {
          fontSize: 11,
          alignment: 'center',
          font: 'Amiri',
        },
        bold: {
          bold: true,
        },
        underline: {
          decoration: 'underline',
        },
        notice: {
          fontSize: 12,
          alignment: 'center',
          font: 'Arial',
          marginBottom: 10,
        },
        table: {
          font: 'Arial',
          marginTop: 10,
          marginBottom: 55,
          fontSize: 12,
        },
        tableHeader: {
          fontSize: 12,
        },
        list: {
          alignment: 'right',
          lineHeight: 1.2,
          fontSize: 11,
          marginBottom: 25,
        },
        signature: {
          alignment: 'left',
          fontSize: 12,
          marginLeft: 50,
          marginBottom: 30,
          bold: true,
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
    //Creating pdf with pdfmake and downloading it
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
    window.electron.ipcRenderer.sendMessage('fetch-prof-surveillance');
    window.electron.ipcRenderer.on('fetched-prof-surveillance', (res: any) => {
      if (!!res?.data.length) printPDF(res?.data);
      else {
        setNoData(true);
      }
    });
    const targetElement = document.querySelector('#pdf-container');
    if (!targetElement) return;
    targetElement.innerHTML = '';
    return () => {
      window.electron.ipcRenderer.removeAllListeners(
        'fetched-prof-surveillance',
      );
      const targetElement = document.querySelector('#pdf-container');
      if (!targetElement) return;
      targetElement.innerHTML = '';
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
};
