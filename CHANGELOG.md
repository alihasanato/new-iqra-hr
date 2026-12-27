# سجل تحديثات بوابة إقرأ للموارد البشرية

هذا الملف يوضح ملخص التحديثات الجديدة للمستخدمين بطريقة مبسطة وغير تقنية.
يضاف هنا كل إصدار جديد قبل نشره، مع توضيح أهم التحسينات والإصلاحات الجديدة.

## الإصدار 0.7.1 || Version 0.7.1

**التحديث:** 27 ديسمبر 2026 || **Updated:** December 27, 2026

### ما الجديد || What's new

- AR: يفتح إصدار Windows شاشة تسجيل الدخول مباشرة ويتصل بخدمة المؤسسة المستضافة.
  EN: The Windows release opens directly to sign-in and connects to the organization's hosted service.
- AR: لم يعد على المستخدم إدخال إعدادات قاعدة البيانات؛ تبقى بيانات الاتصال على الخادم ولا تُضمّن في المثبّت.
  EN: Users no longer enter database settings; connection credentials stay on the server and are not shipped in the installer.

### تحسينات وإصلاحات || Improvements and fixes

- AR: يتصل تطبيق Windows بالخدمة المركزية عبر HTTPS بدلاً من تشغيل نسخة محلية من الخادم وقاعدة البيانات.
  EN: The Windows app connects to the central service over HTTPS instead of running a local server and database connection.
- AR: يتضمن المثبّت عنوان الخدمة فقط، ولا يتضمن بيانات اعتماد قاعدة البيانات.
  EN: The installer contains only the service URL and no database credentials.

## الإصدار 0.7.0 || Version 0.7.0

**تاريخ الإصدار:** 27 ديسمبر 2026 || **Released:** December 27, 2026

### ما الجديد || What's new

- AR: إضافة صفحة للقراءة فقط تعرض أحدث الميزات والتحسينات والإصلاحات من سجل التحديثات.
  EN: Added a read-only page showing the latest features, improvements, and fixes from the release notes.
- AR: إضافة صلاحيات قابلة للتخصيص لكل حساب مستخدم، مع اعتماد الأدوار الحالية كقوالب جاهزة: مسؤول عام، مدير موارد بشرية، مدير قسم، مسؤول رواتب، ومدقق.
  EN: Added customizable permissions with presets for super administrators, HR managers, department managers, payroll officers, and auditors.
- AR: أصبح مدراء الأقسام يرون موظفيهم فقط حسب القسم والمشروعات التي يشرفون عليها.
  EN: Department managers now see only employees in their assigned departments and managed projects.
- AR: تطبيق نطاق رؤية الموظفين على الأصول والحضور والإجازات والرواتب والتقارير وسجل الرقابة ونماذج الإخلاء.
  EN: Employee visibility is scoped across assets, attendance, vacations, payroll, reports, audit logs, and clearance forms.
- AR: منع الحسابات المقيّدة من عرض أو تعديل أو حذف سجلات الموظفين خارج نطاق مسؤوليتها.
  EN: Restricted accounts cannot view, edit, or delete employee records outside their scope.
- AR: تحسين قائمة الصفحات بحسب صلاحيات كل مستخدم.
  EN: Navigation now reflects each user's permissions.

### تحسينات وإصلاحات || Improvements and fixes

- AR: توحيد تحديد نطاق الموظفين في الخادم، وليس الاعتماد على إخفاء الصفحات في واجهة التطبيق فقط.
  EN: Enforced employee scope on the server rather than relying only on hidden interface pages.
- AR: تحسين حفظ واختيار صلاحيات المستخدم عند إنشاء الحساب أو تعديله.
  EN: Improved permission selection and saving when creating or editing accounts.

## الإصدار 0.6.19 || Version 0.6.19

**تاريخ الإصدار:** 23 ديسمبر 2026 || **Released:** December 23, 2026

### ما الجديد || What's new

- AR: تحسين إدارة المشروعات وتحديد المسؤولين عنها داخل الهيكل الإداري.
  EN: Improved project management and assignment of responsible managers.
- AR: توسيع بيانات الموظف لتشمل معلومات إضافية مرتبطة بالمشروع والإدارة.
  EN: Expanded employee records with additional project and department details.
- AR: تحسين واجهة تعديل بيانات الموظف وتنظيم الحقول المدخلة.
  EN: Refined the employee editing screen and organized its fields.
- AR: تحسين ربط بيانات الموظفين بالمشروعات والمشرفين المسؤولين.
  EN: Improved links between employees, projects, and their managers.
- AR: تحديث واجهة التطبيق ومحتوى النصوص الإنجليزية والعربية.
  EN: Updated the app interface and Arabic and English text.

### إصلاحات وتحسينات || Fixes and improvements

- AR: تحسين حفظ واستخراج بيانات الموظفين والمشروعات.
  EN: Improved saving and retrieving employee and project information.
- AR: تحسين اتساق البيانات عند استخدام اسم المشروع ومسؤول المشروعات.
  EN: Improved data consistency for project names and project managers.
- AR: تحسين التحقق من البيانات المرتبطة بالموظف والهيكل الإداري.
  EN: Improved validation of employee and organizational data.

---

## قالب إضافة تحديث جديد || New release template

عند إصدار نسخة جديدة، أضف القسم التالي أعلى الملف وقبل الإصدار السابق. اكتب كل تحديث باللغتين وفق التنسيق الموضح ليظهر في التطبيق:
When publishing a release, add the following section above the previous release. Include each update in both languages using the format below so it appears in the app:

```markdown
## الإصدار رقم_الإصدار || Version version_number

**تاريخ الإصدار:** اليوم والشهر والسنة || **Released:** Month day, year

### ما الجديد || What's new

- AR: وصف مختصر وواضح للميزة الجديدة.
  EN: A concise description of the new feature.

### تحسينات وإصلاحات || Fixes and improvements

- AR: وصف مختصر للإصلاح أو التحسين.
  EN: A concise description of the fix or improvement.

### ملاحظات || Notes

- AR: اذكر أي إجراء مطلوب من المستخدم.
  EN: Mention any action users need to take.
```
