import {
  App,
  Button,
  DatePicker,
  Descriptions,
  Flex,
  Form,
  Input,
  Modal,
  Select,
} from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect, useState } from 'react';
import { comissionsList, tunisiaGovernorates } from '../utils/constants';
import dayjs from 'dayjs';
import { EditOutlined } from '@ant-design/icons';

export const Home = () => {
  const [openSchoolModal, setOpenSchoolModal] = useState(false);
  const [comission, setComission] = useState('');

  const [form] = useForm();
  const schoolData = window.electron.store.get('school');
  const { notification } = App.useApp();

  useEffect(() => {
    if (!schoolData) setOpenSchoolModal(true);
  }, []);
  const onSubmitSchool = (values: any) => {
    window.electron.store.set('school', {
      ...values,
      academicYear: [
        values.academicYear[0].format(),
        values.academicYear[1].format(),
      ],
      academicYearStr: `${values.academicYear[1].year()}/${values.academicYear[0].year()}`,
    });
    notification.success({
      message: 'تم تسجيل بيانات الوئسسة',
    });
    setOpenSchoolModal(false);
  };

  return (
    <div>
      <Flex align="center" gap={5}>
        <Button
          type="text"
          ghost
          icon={<EditOutlined />}
          onClick={() => setOpenSchoolModal(true)}
        ></Button>
        <h1>بيانات المؤسسة</h1>
      </Flex>
      <br />
      {schoolData && (
        <Descriptions
          bordered
          column={1}
          items={[
            {
              label: 'اسم المؤسسة',
              children: schoolData.name,
            },
            {
              label: 'المندوبية الجهوي',
              children: schoolData.comission,
            },
            {
              label: 'المدينة',
              children: schoolData.town,
            },
            {
              label: 'اسم المدير',
              children: schoolData.principal,
            },
          ]}
        />
      )}
      {openSchoolModal && (
        <Modal
          open={openSchoolModal}
          title="بيانات المؤسسة"
          closable={!!schoolData}
          maskClosable={!!schoolData}
          onCancel={() => setOpenSchoolModal(false)}
          footer={
            <Button onClick={() => form.submit()} type="primary">
              تسجيل
            </Button>
          }
        >
          <Form
            form={form}
            onFinish={onSubmitSchool}
            initialValues={
              window.electron.store.get('school')
                ? {
                    ...schoolData,
                    academicYear: [
                      dayjs(schoolData.academicYear[0]),
                      dayjs(schoolData.academicYear[1]),
                    ],
                  }
                : {
                    academicYear: [dayjs(), dayjs().add(1, 'year')],
                  }
            }
            layout="vertical"
          >
            <Form.Item
              name={'comission'}
              label="المندوبية الجهوية"
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال المندوبية الجهوية',
                },
              ]}
            >
              <Select
                allowClear
                showSearch
                options={comissionsList.map((commision) => ({
                  label: commision,
                  value: commision,
                }))}
                placeholder="المندوبية الجهوية"
                onSelect={(value) => setComission(value)}
                filterOption={(inputValue, option) =>
                  option?.value
                    ?.toString()
                    ?.toUpperCase()
                    .indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Form.Item>
            <Form.Item
              name={'town'}
              label="المدينة"
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال المدينة',
                },
              ]}
            >
              <Select
                allowClear
                placeholder="المدينة"
                options={
                  comission
                    ? tunisiaGovernorates
                        .find((gov) => comission?.includes(gov.governorate))
                        ?.municipalities.map((mun) => ({
                          label: mun.name,
                          value: mun.name,
                        }))
                    : []
                }
                filterOption={(inputValue, option) =>
                  option?.value
                    ?.toString()
                    ?.toUpperCase()
                    .indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Form.Item>
            <Form.Item
              name={'name'}
              label="اسم المؤسسة"
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال اسم المؤسسة',
                },
              ]}
            >
              <Input placeholder="اسم المؤسسة" />
            </Form.Item>
            <Form.Item
              name={'principal'}
              label="اسم المدير"
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال اسم المدير',
                },
              ]}
            >
              <Input placeholder="اسم المدير" />
            </Form.Item>
            <Form.Item
              name={'academicYear'}
              label="السنة الدراسية"
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال السنة الدراسية',
                },
              ]}
            >
              <DatePicker.RangePicker
                placeholder={['من', 'إلى']}
                picker="year"
              />
            </Form.Item>
          </Form>
        </Modal>
      )}
    </div>
  );
};

export default Home;
