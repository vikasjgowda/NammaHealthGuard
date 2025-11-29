## GLOBAL ACADEMY OF TECHNOLOGY

```
(An Autonomous Institution Approved by AICTE, Affiliated to VTU, Belagavi, Karnataka)
Ideal Homes Township, Rajarajeshwari Nagar, Bengaluru – 560 098
Department of Information Science & Engineering
Accredited by NBA 2019 - 2025
```
## Synopsis for Final Year Project

# AI Enhanced Public Health Surveillance

# for Vector Borne Diseases in Bengaluru

## Under the Supervision of

## Sharmila Chidaravalli

```
Assistant Professor
```
## Submitted By

```
Keerthan K Acharya – 1GA22IS
Preetham G Shiva – 1GA22IS
Sharan S – 1GA22IS
Vikas J – 1GA22IS
```

```
Title of the
Project
```
```
AI-Enhanced Public Health Surveillance for Vector-Borne
Diseases in Bengaluru
```
```
Project
Classification
```
```
An application-oriented Product with a strong Research component using
machine learning, geospatial analysis, and real-time data for ward-level
outbreak prediction of dengue and malaria.
```
```
Factors
Related
```
```
The project promotes efficient public-health planning and targeted
resource allocation. It strengthens early-warning systems, utilizes ethical,
aggregated data practices, and offers a low-cost, scalable alternative to
traditional reactive disease surveillance.
```
```
SDG
Alignment
```
```
The project supports Good Health (SDG 3), Sustainable Cities (SDG
11), and Reduced Inequalities (SDG 10) by enabling early, localized
disease intervention and improving public health preparedness in urban
environments.
```
## 1. Abstract:

```
Vector-borne diseases such as dengue and malaria remain major public-health challenges in
rapidly urbanizing cities like Bengaluru, where factors such as rainfall variability, stagnant
water, population density, and poor sanitation intensify mosquito breeding and disease
spread. Traditional surveillance systems are reactive, slow, and dependent on delayed
hospital reporting, resulting in late interventions and wider outbreaks. This project proposes
an AI-enhanced public-health surveillance system that integrates environmental data (rainfall,
temperature, humidity) and geospatial factors (elevation, land use, water-body proximity,
population density) with real-time hospital admissions into a unified spatio-temporal
prediction model.
Using machine-learning algorithms implemented in Python and supported by a Node.js
backend, the system generates ward-level outbreak forecasts and visualizes dynamic risk
zones through interactive D3.js heatmaps. The platform enables public-health officials to
identify high-risk areas early, optimize spraying and sanitation efforts, and allocate resources
more efficiently. The proposed framework demonstrates a scalable, data-driven approach to
vector-borne disease prevention, offering a practical digital surveillance solution for
developing urban environments, and ultimately serving as a blueprint for cost-effective,
timely, and targeted epidemic control in resource-constrained settings.
```

## 2. Objective / Motivation:

Vector-borne diseases like malaria and dengue pose major seasonal health challenges in India,

driven by factors such as rainfall, temperature, urbanization, and poor sanitation. Traditional

surveillance methods are reactive, often relying on delayed hospital data and manual

inspections, which hampers timely intervention.

This project proposes a shift to AI-driven proactive surveillance by integrating environmental

data (rainfall, temperature), land use patterns, and real-time hospital admissions into a spatio-

temporal prediction model. Using ML-models—well-suited for tabular and geospatial data—

we forecast disease outbreaks ahead of time, enabling targeted spraying and sanitation efforts

in high-risk zones.

Geospatial features like proximity to water bodies, elevation, and population density enhance

model accuracy. A Node.js backend processes and serves prediction data, while D3.js

heatmaps on the frontend visualize outbreak risk zones, making it easy for public health teams

to interpret and act on insights.

The goal is to equip public health officials with real-time, localized outbreak forecasts for

smarter, data-driven decision-making—crucial in resource-constrained settings. This AI-

enhanced system not only reduces the disease burden but also serves as a scalable blueprint

for digital health surveillance in developing nations, offering a path toward timely, targeted,

and cost-effective epidemic control.

## 3. Problem Statement:

Traditional vector-borne disease surveillance in Bengaluru is slow, imprecise, and affected by

climate variability, creating the need for AI-driven system that use real-time environmental

and hospital data to predict outbreaks and enable timely interventions.

## 4. Novelty:

This project is novel because it combines geospatial machine learning, environmental factors,

and real-time hospital data into a single spatio-temporal prediction model specifically

designed for vector-borne diseases in Bengaluru. Unlike traditional systems that rely on

delayed case reports, it delivers real-time ward-level outbreak forecasts using explainable AI,

making the predictions actionable and transparent. The integration of a Node.js backend with

dynamic D3.js heatmaps provides continuously updated visual risk zones, enabling precise

field interventions such as targeted spraying and sanitation. This end-to-end, full-stack AI

approach offers a scalable and practical framework for proactive public-health surveillance in

developing urban environments.


## 5. Relevance:

Vector-borne diseases like dengue and malaria pose a major health burden in India, especially

in urban slums and flood-prone areas where mosquito breeding is rampant. Traditional

surveillance is often too slow and lacks the detail to detect early warning signs, leading to

delayed responses. With unpredictable climate patterns worsening this, there's an urgent need

for a more accurate, data-driven disease monitoring system.

This project meets that need by integrating environmental, geospatial, and real-time hospital

data for timely, ward-level outbreak predictions. Our AI model, paired with a D3.js

visualization, empowers public health authorities to make informed decisions, allocate

resources efficiently, and implement proactive measures. This enables smarter, faster

surveillance, significantly enhancing India's capacity to manage vector-borne diseases.


## 6. Methodology:

Step 1: Raw Data Input

The system begins by gathering raw, diverse data from three primary sources:

```
 Meteorological APIs: Collects environmental data like rainfall, temperature, and
humidity.
```
```
 Geospatial Data: Acquires geographical information including ward boundaries, land
use, elevation, water bodies, and population density.
```
```
 Hospital Admissions: Receives real-time or historical data on dengue and malaria
cases from hospitals.
```
Step 2: Data Collection & Preprocessing Input data

Undergoes preparation to ensure consistency and model readiness:

```
 Cleaning, Normalization, Filling Missing Values: Ensures data quality and uniformity
across diverse datasets.
```
```
 Feature Engineering (Python): Creates new, predictive features (e.g., rainfall trends,
proximity to water bodies) from the raw data, optimized for ML models.
```
Step 3: AI-Enhanced Platform (Core Processing)

This stage processes the engineered features to generate outbreak predictions:

```
 ML Model (Python): Utilizes machine learning models (e.g., Random Forest,
XGBoost) to analyze processed data.
```
```
 Output: Generates Predictive Risk / Cases per Ward, quantifying the likelihood or
number of disease cases for each specific ward. These predictions directly inform
interventions.
```
Step 4: Backend API

The backend manages data, runs the ML model, and serves predictions:

```
 Technology: Built with Node.js and Express.
```
```
 Functionality: Stores processed data and predictions (e.g., in PostgreSQL) and serves
these predictions to the frontend through APIs.
```

Step 5: Visualization & Action

The final user-facing layer for public health officials:

```
 Frontend Dashboard (D3.js based): Creates an interactive web interface.
```
```
 Features: Displays Interactive Heatmaps with Dynamic Risk Zones and Ward-Level
Alerts. Tooltips provide detailed information (e.g., predicted cases on hover),
enabling public health officials to understand risks and Deploy Interventions
effectively.
```
## References:

 Convolutional Neural Network Based Approach for Automatic Detection of Diseases from
Pomegranate Plants 2024 IEEE International Conference.

 Automated Detection and Classification of Pomegranate Diseases Using CNN and Random
Forest 2024 International Conference on Automation and Computation

 Deep Learning-Based Approach for Pomegranate Fruit Bacterial Blight Disease Detection
using CNN 2023 IEEE Fifth International Conference on Advances in Electronics,
Computers and Communications.

 Performance Analysis of Machine and Deep Learning Techniques for Pomegranate Fruit
Disease Detection and Classification 2025 International Conference on Next Generation
Communication & Information Processing.

 Pomegranate Leaf Disease Classification using Feature Extraction and Machine Learning
Proceedings of the Third International Conference on Smart Electronics and Communication

 Machine Learning Based Pomegranate Plant Leaf Disease Features Extraction and
Evaluation 2024 Second International Conference on Advances in Information Technology.

 Deep Learning-based Disease Detection using Pomegranate Leaf Image.2024 Smart
Technologies, Communication and Robotics.

 Hybrid Transformer-CNN Model for Automated Diagnosis of Pomegranate Fruit Diseases.
2024 10th International Conference on Electrical Energy Systems.

 Study of Disease Identification in Pomegranate Using Leaf Detection Technique. 2022
International Conference on Emerging Smart Computing and Informatics.

 Recognition and Classification of Pomegranate Leaves Diseases by Image Processing and
Machine Learning Techniques. Mangena VenuMadhavan, Dang Ngoc Hoang Thanh, Aditya
Khamparia, Sagar Pande,RahulMalik and Deepak Gupta.


 Detection of Fusarium Wilt Disease in Pomegranate Plants using Deep Learning
Techniques.2024 International Conference on Modeling, Simulation & Intelligent
Computing.

 Disease Detection in Pomegranate using Image Processing. Proceedings of the Fourth
International Conference on Trends in Electronics and Informatics (ICOEI 2020).

 Machine Learning for Accurate and Efficient Pomegranate Fruit Disease Detection: A
Novel Approach to Improve Crop Yield and Quality 2023 7th International Conference On
Computing, Communication, Control And Automation.

 World Health Organization, “Vector-borne diseases,” World Health Organization, 2020.
[Online]. Available: https://www.who.int/news-room/fact-sheets/detail/vector-borne-diseases

 Ministry of Health and Family Welfare, Government of India, “National Framework for
Malaria Elimination in India 2016–2030,” MoHFW, 2016. [Online]. Available:
https://nvbdcp.gov.in/WriteReadData/l892s/National-framework-for-malaria-elimination-in-
India-2016%E2%80%932030.pdf

 J. Chen and W. Wang, “Spatial-temporal modeling for dengue prediction based on
geographical and meteorological data,” BMC Infectious Diseases, vol. 20, p. 673, 2020, doi:
10.1186/s12879- 020 - 05364 - z.

 Phys.org, “India battles seasonal surge in dengue and malaria,” Phys.org, 2022. [Online].
Available: https://phys.org/news/2022- 10 - india-seasonal-surge-dengue-malaria.html

 M. Imran, B. A. McKinney, A. I. K. Butt, P. Palumbo, S. Batool, and H. Aftab, “Optimal
Control Strategies for Dengue and Malaria Co-Infection Disease Model,” Mathematics, vol.
13, no. 1, p. 43, Dec. 2024. [Online]. Available: https://www.mdpi.com/2227-7390/13/1/

 V. M. and D. Lopez, “Enhanced Dengue Outbreak Prediction in Tamilnadu using
Meteorological and Entomological data,” arXiv preprint, arXiv:2306.13456, Jun. 2023.
[Online]. Available: https://arxiv.org/abs/2306.

 Scalable and Privacy-Severity Analysis of Pomegranate Leaf Diseases: Federated Learning
with CNNs 2023 14th International Conference on Computing Communication and
Networking Technologies.


Date:

Signature of Students Signature of Guide


