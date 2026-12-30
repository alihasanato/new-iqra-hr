# سجل تحديثات بوابة إقرأ للموارد البشرية

هذا الملف يوضح ملخص التحديثات الجديدة للمستخدمين بطريقة مبسطة وغير تقنية.
يضاف هنا كل إصدار جديد قبل نشره، مع توضيح أهم التحسينات والإصلاحات الجديدة.

## الإصدار 0.8.4 || Version 0.8.4

**تاريخ الإصدار:** 30 ديسمبر 2026 || **Released:** December 30, 2026

### ما الجديد || What's new

- AR: أصبح بإمكان المستخدم تصفية سجل الموظفين مباشرة حسب المنطقة والبرنامج والمشروع والمحفظة، مع استمرار التصفية باستخدام الهيكل التنظيمي الكامل.
  EN: The employee list can now be filtered directly by region, program, project, and portfolio, while keeping the full organization-tree filter.
- AR: يظهر الموظف المرتبط مسبقاً بالمستوى ضمن نتائج البحث مع تمييزه وتعطيل اختياره، كما يمكن إلغاء ربط الموظف من قائمة موظفي المستوى أثناء تعديل الهيكل.
  EN: Employees already assigned to a level remain visible in search, marked as already added and disabled; employees can also be unassigned from a level's employee list while editing the structure.
- AR: أصبح تصدير الهيكل التنظيمي إلى XLSX يعرضه كمخطط شجري، مع إمكانية طي المستويات وتوسيعها، وتظهر المستويات الجديدة أولاً.
  EN: Organization structures can be exported to XLSX as a tree; sections can be collapsed or expanded, and newly added levels appear first.

### تحسينات وإصلاحات || Improvements and fixes

- AR: تسريع الطلبات المتكررة بإعادة تحميل بيانات قاعدة البيانات عند تغيّرها فقط.
  EN: Repeated requests are faster by reloading database data only when it has changed.
- AR: يعرض شريط التطبيق إصدار البرنامج المحدد في package.json بدلاً من إصدار Electron.
  EN: The app bar now shows the application version from package.json instead of the Electron version.

## الإصدار 0.8.2 || Version 0.8.2

### ما الجديد || What's new

- AR: أصبح تنظيم العمل يتكوّن من محافظ وبرامج ومشاريع ومناطق، مع إمكانية ربط الموظفين والمسؤولين بأي مستوى.
  EN: Work can now be organized into portfolios, programs, projects, and areas, with employees and managers assignable at any level.
- AR: تعرض صفحة الهيكل التنظيمي الموظفين وإحصاءاتهم عند اختيار أي مستوى، مع إمكانية تعديل الهيكل وتعيين الموظفين بسهولة.
  EN: Selecting any level in the organization structure now shows its employees and summary counts, with simpler structure editing and employee assignment.
- AR: يرى المدير الموظفين المرتبطين بالمستوى الذي يشرف عليه والمستويات التابعة له.
  EN: Managers see employees assigned to the organization levels they oversee and the levels beneath them.
- AR: يتطلب استخدام الهيكل الجديد إعادة ربط الموظفين والمسؤولين به.
  EN: Employees and managers need to be assigned again in the new organization structure.

## الإصدار 0.7.1 || Version 0.7.1

**التحديث:** 27 ديسمبر 2026 || **Updated:** December 27, 2026

### ما الجديد || What's new

- AR: بعد التثبيت، يفتح التطبيق مباشرة على شاشة تسجيل الدخول دون الحاجة إلى إعدادات إضافية.
  EN: After installation, the app opens directly to sign-in with no extra setup required.

### تحسينات وإصلاحات || Improvements and fixes

- AR: تحسين موثوقية فتح التطبيق وتسجيل الدخول.
  EN: Improved the reliability of opening the app and signing in.

## الإصدار 0.7.0 || Version 0.7.0

**تاريخ الإصدار:** 27 ديسمبر 2026 || **Released:** December 27, 2026

### ما الجديد || What's new

- AR: إضافة صفحة للقراءة فقط تعرض أحدث الميزات والتحسينات والإصلاحات من سجل التحديثات.
  EN: Added a read-only page showing the latest features, improvements, and fixes from the release notes.
- AR: أصبح بإمكان المسؤول اختيار ما يمكن لكل مستخدم الاطلاع عليه أو إدارته، مع أدوار جاهزة لمختلف المهام.
  EN: Administrators can choose what each user may view or manage, with ready-made roles for common responsibilities.
- AR: يرى مدير القسم الموظفين التابعين له فقط، بما يشمل بيانات الحضور والإجازات والأصول والتقارير المرتبطة بهم.
  EN: Department managers see only their employees and related attendance, vacation, asset, and report information.

### تحسينات وإصلاحات || Improvements and fixes

- AR: تحسين دقة الصلاحيات المعروضة لكل مستخدم عند إنشاء الحساب أو تعديله.
  EN: Improved the permissions shown for each user when creating or editing an account.

## الإصدار 0.6.19 || Version 0.6.19

**تاريخ الإصدار:** 23 ديسمبر 2026 || **Released:** December 23, 2026

### ما الجديد || What's new

- AR: تحسين إدارة المشروعات وتحديد المسؤولين عنها داخل الهيكل الإداري.
  EN: Improved project management and assignment of responsible managers.
- AR: توسيع بيانات الموظف لتشمل معلومات إضافية مرتبطة بالمشروع والإدارة.
  EN: Expanded employee records with additional project and department details.
- AR: تحسين واجهة تعديل بيانات الموظف وتنظيم الحقول المدخلة.
  EN: Refined the employee editing screen and organized its fields.
- AR: تسهيل ربط الموظفين بالمشروعات والمسؤولين عنها.
  EN: Made it easier to connect employees with their projects and managers.
- AR: تحسين ترتيب وتوضيح بعض الشاشات والنصوص.
  EN: Improved the layout and clarity of some screens and text.

### إصلاحات وتحسينات || Fixes and improvements

- AR: تحسين حفظ معلومات الموظفين والمشروعات وعرضها.
  EN: Improved how employee and project information is saved and displayed.
- AR: إصلاح بعض المشكلات في ربط الموظفين بالمشروعات والمسؤولين عنها.
  EN: Fixed issues linking employees to their projects and managers.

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
