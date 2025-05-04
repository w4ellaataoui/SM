//importing pdfmake to generate our PDF file

import { Alert, Typography, notification as notifications } from 'antd';
import dayjs from 'dayjs';
import PdfPrinter from 'pdfmake';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import { formatClassName, rtl } from '../../utils/helpers';
import { amiri, amiriBold, arial, arialBold } from './fonts';

//importing the fonts whichever present inside vfs_fonts file

//importing the encoded font file into our project

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const ExamFiles = () => {
  const [schoolData, setSchoolData] = useState<any>();

  const [noData, setNoData] = useState(false);
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  function printPDF(exams: []) {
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
      info: { title: 'ملفات الامتحانات' },
      pageSize: 'A3',
      language: 'arabe',
      pageOrientation: 'landscape',
      //Specifying content of our file
      content: exams
        .map((exam: any, index) => {
          const subjectTeacher = exam.Class.teachedBy?.find(
            (item: any) => item.Subject.id === exam.LevelSubject.subjectId,
          )?.Prof?.name;
          return [
            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        {
                          style: 'header',

                          stack: [
                            ' ',
                            rtl(
                              `${dayjs(exam.startDate).format('dddd YYYY/MM/DD')} `,
                            ),
                          ],
                        },
                        {
                          alignment: 'center',
                          style: 'header',
                          width: 'auto',
                          stack: [
                            rtl('وزارة التربية'),
                            rtl(
                              `المندوبية الجهوية للتربية ب${schoolData?.comission}`,
                            ),
                            rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
                          ],
                        },
                      ],
                    },
                    {
                      alignment: 'center',
                      style: 'title',
                      text: rtl('الأسبوع المغلق'),
                    },
                    {
                      columns: [
                        {
                          alignment: 'center',

                          stack: [
                            {
                              canvas: [
                                // Outer border rectangle
                                {
                                  type: 'rect',
                                  x: 0, // x-coordinate of top-left corner
                                  y: 0, // y-coordinate of top-left corner
                                  w: 200, // width of the box
                                  h: 90, // height of the box
                                  r: 10, // radius of rounded corners
                                  lineWidth: 1, // Thickness of the border
                                  lineColor: '#000000', // Color of the border (black)
                                  color: 'transparent', // No background color, just a border
                                },
                                // Inner colored rectangle
                                {
                                  type: 'rect',
                                  x: 1,
                                  y: 1,
                                  w: 198,
                                  h: 88,
                                  r: 10,
                                  lineWidth: 0,
                                  color: '#f0f0f0',
                                },
                              ],
                            },
                            {
                              text: rtl(
                                `القاعة: ${exam.classroom?.name || ''} `,
                              ),
                              style: 'box-text',
                              margin: [0, -55, 50, 0],
                            },
                          ],
                        },
                        {
                          alignment: 'center',
                          stack: [
                            {
                              canvas: [
                                {
                                  type: 'rect',
                                  x: 0,
                                  y: 0,
                                  w: 200,
                                  h: 90,
                                  r: 10,
                                  lineWidth: 1,
                                },
                              ],
                            },
                            {
                              text:
                                formatClassName(exam.Class.name) +
                                rtl(`القسم: `)
                                  .concat('\n')
                                  .concat(
                                    exam.Group
                                      ? `${exam.Group?.name.replace('‎', ' ')}`
                                      : '',
                                  ),
                              style: 'box-text',
                              margin: [0, -55, 50, 0],
                            },
                          ],
                        },
                      ],
                    },
                    {
                      style: 'exam-infos',
                      alignment: 'center',
                      stack: [
                        {
                          canvas: [
                            {
                              type: 'rect',
                              x: 0,
                              y: 0,
                              w: 500,
                              h: 90,
                              r: 10,
                              lineWidth: 3,
                            },
                            {
                              type: 'rect',
                              x: 3,
                              y: 3,
                              w: 494,
                              h: 84,
                              r: 8,
                              lineWidth: 1,
                            },
                          ],
                        },
                        {
                          text: [
                            rtl(`${exam.LevelSubject.Subject.name}`),
                            {
                              text: 'المادة: ',
                              bold: true,
                            },
                            '\n\n',
                            rtl(
                              `   ${dayjs.utc(exam.endDate).format('hh:mm')}   `,
                            ),

                            { text: 'إلى:', bold: true },

                            rtl(
                              ` س   ${dayjs.utc(exam.startDate).format('hh:mm')}   `,
                            ),

                            {
                              text: 'التوقيت: ',
                              bold: true,
                            },
                          ],
                          style: 'box-text',
                          margin: [0, -75, 50, 0],
                        },
                      ],
                    },
                    {
                      style: 'students-total',
                      alignment: 'center',
                      stack: [
                        {
                          canvas: [
                            {
                              type: 'rect',
                              x: 0,
                              y: 0,
                              w: 300,
                              h: 85,
                              r: 10,
                              lineWidth: 2,
                            },
                          ],
                        },
                        {
                          text: [
                            {
                              text: exam.Group
                                ? exam.Group.size
                                : exam.Class.size,
                            },
                            {
                              text: rtl('العدد الجملي للتلاميذ: '),
                              bold: true,
                            },
                          ],
                          style: 'total-text',
                          margin: [0, -70, 0, 0],
                        },
                        {
                          text: '\n الحاضرون:',
                          bold: true,
                          style: 'sub-total',
                          margin: [200, -15, 0, 0],
                        },
                        {
                          text: 'الغائبون: ' + '             ***',
                          bold: true,
                          style: 'sub-total',
                          margin: [-100, -15, 0, 0],
                        },
                      ],
                    },
                    {
                      style: 'observer',
                      alignment: 'center',
                      stack: [
                        {
                          canvas: [
                            {
                              type: 'rect',
                              x: 0,
                              y: 0,
                              w: 550,
                              h: 90,
                              r: 40,
                              lineWidth: 0,
                              color: '#f0f0f0',
                            },
                            {
                              type: 'rect',
                              x: 0,
                              y: 0,
                              w: 550,
                              h: 90,
                              r: 40,
                              lineWidth: 1,
                            },
                          ],
                        },
                        {
                          text: [
                            {
                              text: rtl(
                                `الاستاذ)ة( المراقب)ة(: ${exam?.observer?.name || ''}                  الإمضاء`,
                              ),
                              bold: true,
                            },
                            '\n',

                            {
                              text: rtl(
                                `أستاذ)ة( المادة: ${subjectTeacher || ''}`,
                              ),
                              bold: true,
                            },
                          ],
                          style: ['box-text', 'observer-text'],
                          margin: [0, -75, 15, 0],
                        },
                      ],
                    },

                    {
                      style: 'notes',
                      alignment: 'center',
                      stack: [
                        {
                          svg: `<?xml version="1.0" encoding="UTF-8"?>
                <svg id="Layer_3" data-name="Layer 3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850.98 250.85">
                  <defs>
                    <style>
                      .cls-1 {
                        fill: #000;
                        stroke-width: 0px;
                      }
                    </style>
                  </defs>
                  <path class="cls-1" d="M770.25,245.11H80.72c0-53.05-33.62-74.63-80.72-74.63v-95.84c57.38,0,80.72-31.08,80.72-74.63h689.53c0,53.05,33.62,74.63,80.73,74.63v95.84c-57.56,0-80.73,31.27-80.73,74.63ZM90.76,237.85h670.69c4.88-43.35,39.39-77.86,82.74-82.74v-65.89c-43.35-4.88-77.86-39.39-82.74-82.74H90.76c-4.88,43.35-39.39,77.86-82.74,82.74v65.89c43.35,4.88,77.86,39.39,82.74,82.74Z"/>
                  <rect class="cls-1" x="422.81" y="1.34" width="5.36" height="242.43"/>
                </svg>
    `,
                          fit: [700, 150],
                        },
                        {
                          text: [
                            '..............................                    ..................................',
                            '\n\n',
                            '..............................                    ..................................',
                            '\n\n',
                            '..............................                    ..................................',
                          ],
                          style: ['box-text'],
                          margin: [0, -130, 95, 0],
                        },
                      ],
                    },
                  ],
                },
                {},
              ],
            },
            index === exams.length - 1
              ? {}
              : {
                  text: '',
                  pageBreak: 'after',
                },
          ];
        })
        //!A4
        //         .map((exam: any, index) => {
        //           const subjectTeacher = exam.Class.teachedBy?.find(
        //             (item: any) => item.Subject.id === exam.LevelSubject.subjectId,
        //           )?.Prof?.name;
        //           return [
        //             {
        //               columns: [
        //                 {
        //                   style: 'header',

        //                   stack: [
        //                     ' ',
        //                     rtl(`${dayjs(exam.startDate).format('YYYY/MM/DD')} `),
        //                   ],
        //                 },
        //                 {
        //                   alignment: 'center',
        //                   style: 'header',
        //                   width: 'auto',
        //                   stack: [
        //                     rtl('وزارة التربية'),
        //                     rtl(`المندوبية الجهوية للتربية ب${schoolData?.comission}`),
        //                     rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
        //                   ],
        //                 },
        //               ],
        //             },
        //             {
        //               alignment: 'center',
        //               style: 'title',
        //               text: rtl('الأسبوع المغلق'),
        //             },
        //             {
        //               columns: [
        //                 {
        //                   alignment: 'center',

        //                   stack: [
        //                     {
        //                       canvas: [
        //                         // Outer border rectangle
        //                         {
        //                           type: 'rect',
        //                           x: 0, // x-coordinate of top-left corner
        //                           y: 0, // y-coordinate of top-left corner
        //                           w: 200, // width of the box
        //                           h: 90, // height of the box
        //                           r: 10, // radius of rounded corners
        //                           lineWidth: 1, // Thickness of the border
        //                           lineColor: '#000000', // Color of the border (black)
        //                           color: 'transparent', // No background color, just a border
        //                         },
        //                         // Inner colored rectangle
        //                         {
        //                           type: 'rect',
        //                           x: 1,
        //                           y: 1,
        //                           w: 198,
        //                           h: 88,
        //                           r: 10,
        //                           lineWidth: 0,
        //                           color: '#f0f0f0',
        //                         },
        //                       ],
        //                     },
        //                     {
        //                       text: rtl(`القاعة: ${exam.classroom?.name || ''} `),
        //                       style: 'box-text',
        //                       margin: [0, -55, 50, 0],
        //                     },
        //                   ],
        //                 },
        //                 {
        //                   alignment: 'center',
        //                   stack: [
        //                     {
        //                       canvas: [
        //                         {
        //                           type: 'rect',
        //                           x: 0,
        //                           y: 0,
        //                           w: 200,
        //                           h: 90,
        //                           r: 10,
        //                           lineWidth: 1,
        //                         },
        //                       ],
        //                     },
        //                     {
        //                       text:
        //                         formatClassName(exam.Class.name) +
        //                         rtl(`القسم: `)
        //                           .concat('\n')
        //                           .concat(
        //                             exam.Group
        //                               ? `${exam.Group?.name.replace('‎', ' ')}`
        //                               : '',
        //                           ),
        //                       style: 'box-text',
        //                       margin: [0, -55, 50, 0],
        //                     },
        //                   ],
        //                 },
        //               ],
        //             },
        //             {
        //               style: 'exam-infos',
        //               alignment: 'center',
        //               stack: [
        //                 {
        //                   canvas: [
        //                     {
        //                       type: 'rect',
        //                       x: 0,
        //                       y: 0,
        //                       w: 500,
        //                       h: 90,
        //                       r: 10,
        //                       lineWidth: 3,
        //                     },
        //                     {
        //                       type: 'rect',
        //                       x: 3,
        //                       y: 3,
        //                       w: 494,
        //                       h: 84,
        //                       r: 8,
        //                       lineWidth: 1,
        //                     },
        //                   ],
        //                 },
        //                 {
        //                   text: [
        //                     rtl(`${exam.LevelSubject.Subject.name}`),
        //                     {
        //                       text: 'المادة: ',
        //                       bold: true,
        //                     },
        //                     '\n\n',
        //                     rtl(`   ${dayjs(exam.endDate).format('hh:mm')}   `),

        //                     { text: 'إلى:', bold: true },

        //                     rtl(` س   ${dayjs(exam.startDate).format('hh:mm')}   `),

        //                     {
        //                       text: 'التوقيت: ',
        //                       bold: true,
        //                     },
        //                   ],
        //                   style: 'box-text',
        //                   margin: [0, -75, 50, 0],
        //                 },
        //               ],
        //             },
        //             {
        //               style: 'students-total',
        //               alignment: 'center',
        //               stack: [
        //                 {
        //                   canvas: [
        //                     {
        //                       type: 'rect',
        //                       x: 0,
        //                       y: 0,
        //                       w: 300,
        //                       h: 45,
        //                       r: 10,
        //                       lineWidth: 2,
        //                     },
        //                   ],
        //                 },
        //                 {
        //                   text: [
        //                     {
        //                       text: '.....',
        //                     },
        //                     {
        //                       text: rtl('العدد الجملي للتلاميذ: '),
        //                       bold: true,
        //                     },
        //                   ],
        //                   style: 'total-text',
        //                   margin: [0, -35, 0, 0],
        //                 },
        //               ],
        //             },
        //             {
        //               style: 'observer',
        //               alignment: 'center',
        //               stack: [
        //                 {
        //                   canvas: [
        //                     {
        //                       type: 'rect',
        //                       x: 0,
        //                       y: 0,
        //                       w: 550,
        //                       h: 90,
        //                       r: 40,
        //                       lineWidth: 0,
        //                       color: '#f0f0f0',
        //                     },
        //                     {
        //                       type: 'rect',
        //                       x: 0,
        //                       y: 0,
        //                       w: 550,
        //                       h: 90,
        //                       r: 40,
        //                       lineWidth: 1,
        //                     },
        //                   ],
        //                 },
        //                 {
        //                   text: [
        //                     {
        //                       text: rtl(
        //                         `الاستاذ)ة( المراقب)ة(: ${exam?.observer?.name || ''}                  الإمضاء`,
        //                       ),
        //                       bold: true,
        //                     },
        //                     '\n',

        //                     {
        //                       text: rtl(`أستاذ)ة( المادة: ${subjectTeacher || ''}`),
        //                       bold: true,
        //                     },
        //                   ],
        //                   style: ['box-text', 'observer-text'],
        //                   margin: [0, -75, 0, 0],
        //                 },
        //               ],
        //             },

        //             {
        //               style: 'notes',
        //               alignment: 'center',
        //               stack: [
        //                 {
        //                   svg: `<?xml version="1.0" encoding="UTF-8"?>
        //                   <svg id="Layer_3" data-name="Layer 3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850.98 250.85">
        //                     <defs>
        //                       <style>
        //                         .cls-1 {
        //                           fill: #000;
        //                           stroke-width: 0px;
        //                         }
        //                       </style>
        //                     </defs>
        //                     <path class="cls-1" d="M770.25,245.11H80.72c0-53.05-33.62-74.63-80.72-74.63v-95.84c57.38,0,80.72-31.08,80.72-74.63h689.53c0,53.05,33.62,74.63,80.73,74.63v95.84c-57.56,0-80.73,31.27-80.73,74.63ZM90.76,237.85h670.69c4.88-43.35,39.39-77.86,82.74-82.74v-65.89c-43.35-4.88-77.86-39.39-82.74-82.74H90.76c-4.88,43.35-39.39,77.86-82.74,82.74v65.89c43.35,4.88,77.86,39.39,82.74,82.74Z"/>
        //                     <rect class="cls-1" x="422.81" y="1.34" width="5.36" height="242.43"/>
        //                   </svg>
        // `,
        //                   fit: [700, 150],
        //                 },
        //                 {
        //                   text: [
        //                     '.......................................        ..........................................',
        //                     '\n\n',
        //                     '.......................................        ..........................................',
        //                     '\n\n',
        //                     '.......................................        ..........................................',
        //                   ],
        //                   style: ['box-text'],
        //                   margin: [0, -130, 65, 0],
        //                 },
        //               ],
        //             },
        //             index === exams.length - 1
        //               ? {}
        //               : {
        //                   text: '',
        //                   pageBreak: 'after',
        //                 },
        //           ];
        //         })
        .flat() as Content,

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
          fontSize: 32,
          marginTop: 10,
          marginBottom: 15,
          characterSpacing: 1,
          alignment: 'center',
          font: 'Amiri',
          bold: true,
        },
        'box-text': {
          fontSize: 15,
          alignment: 'right',
        },
        'exam-infos': {
          marginTop: 70,
        },
        'students-total': {
          marginTop: 40,
          fontSize: 16,
        },
        'total-text': {
          alignment: 'center',
          characterSpacing: 1,
          font: 'Amiri',
        },
        observer: {
          marginTop: 40,
          fontSize: 16,
        },
        'observer-text': {
          font: 'Amiri',
          lineHeight: 1.2,
        },
        'prof-name': {
          font: 'Arial',
        },
        notes: {
          marginTop: 50,
        },
        'sub-total': {
          font: 'Amiri',
          lineHeight: 0.6,
        },
      },
    };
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
    window.electron.ipcRenderer.sendMessage('fetch-all-exams');

    window.electron.ipcRenderer.on('fetched-all-exams', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      if (!!res?.exams.length) printPDF(res.exams);
      else {
        setNoData(true);
      }
    });
    const targetElement = document.querySelector('#pdf-container');
    if (!targetElement) return;
    targetElement.innerHTML = '';
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-all-exams');
      const targetElement = document.querySelector('#pdf-container');
      if (!targetElement) return;
      targetElement.innerHTML = '';
    };
  }, [schoolData]);
  useEffect(() => {
    const schoolData = window.electron.store.get('school');
    setSchoolData(schoolData);
  }, []);
  return (
    <div>
      <div id="pdf-container" />
      {noData && (
        <Alert
          type="warning"
          message={<Typography.Text strong>لا توجد معطيات</Typography.Text>}
          showIcon
          description="قم ببرمجة الاسبوع المغلق أولاً, ثم بتعين حصص المراقبة"
        />
      )}
      {contextHolder}
    </div>
  );
};
